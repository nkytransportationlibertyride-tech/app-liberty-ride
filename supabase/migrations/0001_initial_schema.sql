-- 0001_initial_schema.sql
-- Liberty Ride B2B Mobility Platform — Non-destructive initial PostgreSQL schema
-- Execute in Supabase SQL Editor or via `supabase db push` in order: 0001 -> 0002 -> seed.sql

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users; platform_role must NEVER be user-editable)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  title text,
  platform_role text not null default 'none'
    check (platform_role in ('super_admin', 'operations_manager', 'dispatcher', 'driver', 'none')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Organizations (internal Liberty Ride, business clients, fleet partners)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('internal', 'hotel', 'corporate', 'senior_living', 'travel_agency', 'fleet_partner', 'other_business')),
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended', 'inactive')),
  contact_person text not null,
  email text not null,
  phone text,
  billing_address text,
  website text,
  internal_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Organization Memberships (users may belong to multiple orgs with distinct roles)
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('business_admin', 'business_booker', 'business_viewer', 'fleet_partner_admin')),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz not null default now(),
  unique (organization_id, profile_id)
);

-- 4. Drivers
create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  driver_code text not null unique,
  profile_id uuid references public.profiles (id) on delete set null,
  organization_id uuid not null references public.organizations (id),
  full_name text not null,
  phone text not null,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'on_trip', 'offline', 'suspended')),
  license_verification text not null default 'pending' check (license_verification in ('pending', 'verified', 'expired', 'rejected')),
  background_check text not null default 'pending' check (background_check in ('pending', 'verified', 'expired', 'rejected')),
  service_area text not null default 'Northern Kentucky / CVG',
  is_available boolean not null default false,
  availability_notes text default '',
  completed_trips_count integer not null default 0 check (completed_trips_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Vehicles
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  vehicle_code text not null unique,
  organization_id uuid not null references public.organizations (id),
  make text not null,
  model text not null,
  year integer not null check (year between 2015 and 2035),
  color text not null,
  license_plate text not null unique,
  capacity integer not null check (capacity between 1 and 20),
  category text not null check (category in ('sedan', 'suv', 'minivan', 'passenger_van')),
  status text not null default 'pending' check (status in ('pending', 'available', 'on_trip', 'maintenance', 'inactive')),
  accessibility_features text default '',
  insurance_verification text not null default 'pending' check (insurance_verification in ('pending', 'verified', 'expired', 'rejected')),
  registration_verification text not null default 'pending' check (registration_verification in ('pending', 'verified', 'expired', 'rejected')),
  inspection_expires_at date not null,
  default_driver_id uuid references public.drivers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Bookings (money stored in integer cents USD; timestamps stored in UTC)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  organization_id uuid not null references public.organizations (id),
  requested_by_profile_id uuid references public.profiles (id) on delete set null,
  requested_by_name text not null,
  requested_by_email text,
  requested_by_phone text,
  passenger_name text not null,
  passenger_phone text not null,
  passenger_email text,
  service_type text not null check (service_type in (
    'airport_transfer', 'corporate_transportation', 'hotel_guest_transportation',
    'executive_transportation', 'senior_living_transportation',
    'travel_tourism_transportation', 'long_distance_transportation', 'group_transportation'
  )),
  pickup_at_utc timestamptz not null,
  estimated_duration_minutes integer not null default 60 check (estimated_duration_minutes > 0),
  passenger_count integer not null check (passenger_count between 1 and 14),
  requested_vehicle_category text not null check (requested_vehicle_category in ('sedan', 'suv', 'minivan', 'passenger_van')),
  accessibility_required boolean not null default false,
  flight_number text default '',
  special_instructions text default '',
  internal_notes text default '',
  estimated_price_cents integer not null default 0 check (estimated_price_cents >= 0),
  quoted_price_cents integer check (quoted_price_cents >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  assigned_driver_id uuid references public.drivers (id) on delete set null,
  assigned_vehicle_id uuid references public.vehicles (id) on delete set null,
  status text not null default 'requested' check (status in (
    'requested', 'quoted', 'confirmed', 'dispatching', 'assigned',
    'driver_en_route', 'passenger_onboard', 'completed', 'cancelled', 'no_show'
  )),
  cancellation_reason text,
  driver_issue_report text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_pickup on public.bookings (pickup_at_utc);
create index if not exists idx_bookings_org on public.bookings (organization_id);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_bookings_driver on public.bookings (assigned_driver_id);

-- 7. Booking Locations (pickup, intermediate stops, dropoff)
create table if not exists public.booking_locations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  sequence integer not null check (sequence >= 0),
  location_type text not null check (location_type in ('pickup', 'stop', 'dropoff')),
  address text not null,
  label text,
  unique (booking_id, sequence)
);

-- 8. Dispatch Offers (future automated / offer workflow foundation)
create table if not exists public.dispatch_offers (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  driver_id uuid not null references public.drivers (id) on delete cascade,
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  reason text,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

-- 9. Booking Assignments
create table if not exists public.booking_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  driver_id uuid not null references public.drivers (id),
  vehicle_id uuid not null references public.vehicles (id),
  assigned_by uuid references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now(),
  accepted_at timestamptz,
  declined_at timestamptz,
  decline_reason text,
  estimated_duration_minutes integer not null default 60,
  buffer_minutes integer not null default 30,
  is_active boolean not null default true
);

-- 10. Booking Status History (audit trail)
create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_by_name text not null,
  note text default '',
  created_at timestamptz not null default now()
);

-- 11. Partner Applications
create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_name text not null,
  company_name text default '',
  email text not null,
  phone text not null,
  application_type text not null check (application_type in ('independent_driver', 'vehicle_owner', 'fleet_company', 'transportation_provider')),
  vehicle_category text not null check (vehicle_category in ('sedan', 'suv', 'minivan', 'passenger_van', 'mixed_fleet')),
  fleet_count integer not null default 1 check (fleet_count >= 1),
  service_area text not null,
  additional_info text default '',
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'approved', 'rejected')),
  review_notes text default '',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 12. Customer Inquiries
create table if not exists public.customer_inquiries (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  service_interest text not null,
  estimated_monthly_trips text,
  message text not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'converted', 'closed')),
  created_at timestamptz not null default now()
);
