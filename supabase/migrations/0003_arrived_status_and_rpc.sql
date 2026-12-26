-- Liberty Ride — Migration 0003 (Non-Destructive)
-- Adds 'arrived_at_pickup' booking status support, dispatch query indexes,
-- and a transactional assign_booking_dispatch RPC with FOR UPDATE locking
-- to prevent concurrent double-booking race conditions.

-- 1. Safely update booking status CHECK constraint to include 'arrived_at_pickup'.
DO $$
DECLARE
  v_constraint_name text;
BEGIN
  SELECT c.conname
    INTO v_constraint_name
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
   WHERE n.nspname = 'public'
     AND t.relname = 'bookings'
     AND c.contype = 'c'
     AND pg_get_constraintdef(c.oid) ILIKE '%driver_en_route%';

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.bookings DROP CONSTRAINT %I', v_constraint_name);
  END IF;

  ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_status_check
    CHECK (status IN (
      'requested',
      'quoted',
      'confirmed',
      'dispatching',
      'assigned',
      'driver_en_route',
      'arrived_at_pickup',
      'passenger_onboard',
      'completed',
      'cancelled',
      'no_show'
    ));
END $$;

-- 2. Helpful indexes for mobile dispatch & driver queues.
CREATE INDEX IF NOT EXISTS idx_bookings_status_pickup
  ON public.bookings (status, pickup_at_utc);

CREATE INDEX IF NOT EXISTS idx_bookings_driver_pickup
  ON public.bookings (assigned_driver_id, pickup_at_utc)
  WHERE assigned_driver_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_vehicle_pickup
  ON public.bookings (assigned_vehicle_id, pickup_at_utc)
  WHERE assigned_vehicle_id IS NOT NULL;

-- 3. Transactional manual dispatch assignment RPC.
-- Enforces platform staff role, verification checks, passenger capacity,
-- and overlapping buffer window prevention under row locks.
CREATE OR REPLACE FUNCTION public.assign_booking_dispatch(
  p_booking_id uuid,
  p_driver_id uuid,
  p_vehicle_id uuid,
  p_buffer_minutes integer DEFAULT 30
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_booking public.bookings%ROWTYPE;
  v_driver public.drivers%ROWTYPE;
  v_vehicle public.vehicles%ROWTYPE;
  v_conflict_count integer;
  v_new_start timestamptz;
  v_new_end timestamptz;
  v_buffer interval := make_interval(mins => GREATEST(0, COALESCE(p_buffer_minutes, 30)));
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required for dispatch assignment';
  END IF;

  IF NOT public.is_platform_staff() THEN
    RAISE EXCEPTION 'Only Liberty Ride operations staff may assign dispatch';
  END IF;

  SELECT * INTO v_booking
    FROM public.bookings
   WHERE id = p_booking_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_booking.status NOT IN ('requested', 'quoted', 'confirmed', 'dispatching', 'assigned') THEN
    RAISE EXCEPTION 'Booking status % is not eligible for dispatch assignment', v_booking.status;
  END IF;

  SELECT * INTO v_driver
    FROM public.drivers
   WHERE id = p_driver_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Driver not found';
  END IF;

  IF v_driver.status NOT IN ('active', 'on_trip', 'offline')
     OR v_driver.license_verification <> 'verified'
     OR v_driver.background_check <> 'verified' THEN
    RAISE EXCEPTION 'Driver is not eligible or has incomplete compliance verification';
  END IF;

  SELECT * INTO v_vehicle
    FROM public.vehicles
   WHERE id = p_vehicle_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vehicle not found';
  END IF;

  IF v_vehicle.status NOT IN ('available', 'on_trip')
     OR v_vehicle.insurance_verification <> 'verified'
     OR v_vehicle.registration_verification <> 'verified' THEN
    RAISE EXCEPTION 'Vehicle is not eligible or has incomplete verification';
  END IF;

  IF v_vehicle.capacity < v_booking.passenger_count THEN
    RAISE EXCEPTION 'Vehicle capacity (%) is below requested passenger count (%)',
      v_vehicle.capacity, v_booking.passenger_count;
  END IF;

  v_new_start := v_booking.pickup_at_utc;
  v_new_end := v_booking.pickup_at_utc
    + make_interval(mins => GREATEST(20, COALESCE(v_booking.estimated_duration_minutes, 60)))
    + v_buffer;

  SELECT count(*) INTO v_conflict_count
    FROM public.bookings b
   WHERE b.id <> v_booking.id
     AND b.status IN ('assigned', 'driver_en_route', 'arrived_at_pickup', 'passenger_onboard')
     AND (b.assigned_driver_id = p_driver_id OR b.assigned_vehicle_id = p_vehicle_id)
     AND tstzrange(
           b.pickup_at_utc,
           b.pickup_at_utc + make_interval(mins => GREATEST(20, COALESCE(b.estimated_duration_minutes, 60))) + v_buffer,
           '[)'
         ) && tstzrange(v_new_start, v_new_end, '[)');

  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'Scheduling conflict detected within the %-minute operational buffer', p_buffer_minutes;
  END IF;

  UPDATE public.assignments
     SET is_active = false, updated_at = now()
   WHERE booking_id = v_booking.id AND is_active = true;

  INSERT INTO public.assignments (booking_id, driver_id, vehicle_id, assigned_by, is_active)
  VALUES (v_booking.id, p_driver_id, p_vehicle_id, v_actor_id, true);

  UPDATE public.bookings
     SET assigned_driver_id = p_driver_id,
         assigned_vehicle_id = p_vehicle_id,
         status = 'assigned',
         updated_at = now()
   WHERE id = v_booking.id
   RETURNING * INTO v_booking;

  INSERT INTO public.booking_status_history (booking_id, from_status, to_status, changed_by, note)
  VALUES (
    v_booking.id,
    v_booking.status,
    'assigned',
    v_actor_id,
    'Assigned via transactional dispatch RPC'
  );

  RETURN v_booking;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_booking_dispatch(uuid, uuid, uuid, integer) FROM public;
GRANT EXECUTE ON FUNCTION public.assign_booking_dispatch(uuid, uuid, uuid, integer) TO authenticated;
