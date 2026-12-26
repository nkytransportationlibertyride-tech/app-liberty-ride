import type {
  ActiveUserRole,
  Booking,
  BookingStatus,
  Driver,
  DriverStatus,
  Organization,
  PartnerApplication,
  PortalArea,
  PricingRule,
  ServiceType,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
} from '../../types/domain';

export const DEFAULT_TIMEZONE = 'America/New_York';

export const VEHICLE_CATEGORY_LABELS: Record<VehicleCategory, string> = {
  sedan: 'Sedan',
  suv: 'SUV',
  minivan: 'Minivan',
  passenger_van: 'Passenger Van',
};

export const VEHICLE_CATEGORY_CAPACITY: Record<VehicleCategory, number> = {
  sedan: 3,
  suv: 6,
  minivan: 6,
  passenger_van: 14,
};

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  airport_transfer: 'Airport Transfer',
  corporate_transportation: 'Corporate Transportation',
  hotel_guest_transportation: 'Hotel Guest Transportation',
  executive_transportation: 'Executive Transportation',
  senior_living_transportation: 'Senior Living Transportation',
  travel_tourism_transportation: 'Travel & Tourism',
  long_distance_transportation: 'Long-Distance',
  group_transportation: 'Group Transportation',
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  requested: 'Requested',
  quoted: 'Quoted',
  confirmed: 'Confirmed',
  dispatching: 'Dispatching',
  assigned: 'Assigned',
  driver_en_route: 'Driver En Route',
  arrived_at_pickup: 'Arrived at Pickup',
  passenger_onboard: 'Passenger Onboard',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No Show',
};

export const DRIVER_STATUS_LABELS: Record<DriverStatus, string> = {
  pending: 'Pending',
  active: 'Active',
  on_trip: 'On Trip',
  offline: 'Offline',
  suspended: 'Suspended',
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  pending: 'Pending',
  available: 'Available',
  on_trip: 'On Trip',
  maintenance: 'Maintenance',
  inactive: 'Inactive',
};

export const ROLE_LABELS: Record<ActiveUserRole, string> = {
  super_admin: 'Super Administrator',
  operations_manager: 'Operations Manager',
  dispatcher: 'Dispatcher',
  business_admin: 'Business Account Admin',
  business_booker: 'Business Booker',
  business_viewer: 'Business Viewer',
  driver: 'Driver',
  fleet_partner_admin: 'Fleet Partner Admin',
};

export const ACTIVE_TRIP_STATUSES: BookingStatus[] = [
  'driver_en_route',
  'arrived_at_pickup',
  'passenger_onboard',
];

export const UNASSIGNED_ELIGIBLE_STATUSES: BookingStatus[] = [
  'requested',
  'quoted',
  'confirmed',
  'dispatching',
];

export const BLOCKING_SCHEDULE_STATUSES: BookingStatus[] = [
  'assigned',
  'driver_en_route',
  'arrived_at_pickup',
  'passenger_onboard',
];

const OPS_ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['quoted', 'confirmed', 'dispatching', 'cancelled'],
  quoted: ['confirmed', 'dispatching', 'cancelled'],
  confirmed: ['dispatching', 'assigned', 'cancelled', 'no_show'],
  dispatching: ['assigned', 'confirmed', 'cancelled'],
  assigned: ['dispatching', 'driver_en_route', 'cancelled', 'no_show'],
  driver_en_route: ['arrived_at_pickup', 'passenger_onboard', 'cancelled', 'no_show'],
  arrived_at_pickup: ['passenger_onboard', 'cancelled', 'no_show'],
  passenger_onboard: ['completed', 'cancelled'],
  completed: [],
  cancelled: ['requested'],
  no_show: [],
};

const DRIVER_ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: [],
  quoted: [],
  confirmed: [],
  dispatching: [],
  assigned: ['driver_en_route'],
  driver_en_route: ['arrived_at_pickup'],
  arrived_at_pickup: ['passenger_onboard'],
  passenger_onboard: ['completed'],
  completed: [],
  cancelled: [],
  no_show: [],
};

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus,
  portal: PortalArea
): boolean {
  if (from === to) return false;
  if (portal === 'ops') {
    return OPS_ALLOWED_TRANSITIONS[from].includes(to);
  }
  if (portal === 'driver') {
    return DRIVER_ALLOWED_TRANSITIONS[from].includes(to);
  }
  return false;
}

export interface AssignmentEligibilityResult {
  eligible: boolean;
  reasons: string[];
}

export function checkTimeWindowsOverlap(
  startAMs: number,
  durationAMin: number,
  startBMs: number,
  durationBMin: number,
  bufferMinutes: number
): boolean {
  const endAMs = startAMs + (durationAMin + bufferMinutes) * 60_000;
  const endBMs = startBMs + (durationBMin + bufferMinutes) * 60_000;
  return startAMs < endBMs && startBMs < endAMs;
}

export function evaluateDispatchAssignment(params: {
  booking: Booking;
  driver: Driver;
  vehicle: Vehicle;
  existingBookings: Booking[];
  bufferMinutes: number;
  defaultDurationMinutes: number;
}): AssignmentEligibilityResult {
  const {
    booking,
    driver,
    vehicle,
    existingBookings,
    bufferMinutes,
    defaultDurationMinutes,
  } = params;
  const reasons: string[] = [];

  if (driver.status === 'pending' || driver.status === 'suspended') {
    reasons.push(`Driver status is ${DRIVER_STATUS_LABELS[driver.status]} and cannot be dispatched.`);
  }
  if (driver.licenseVerification !== 'verified') {
    reasons.push('Driver license verification is not complete.');
  }
  if (driver.backgroundCheck !== 'verified') {
    reasons.push('Driver background check verification is not complete.');
  }

  if (vehicle.status === 'pending' || vehicle.status === 'maintenance' || vehicle.status === 'inactive') {
    reasons.push(`Vehicle status is ${VEHICLE_STATUS_LABELS[vehicle.status]} and unavailable for dispatch.`);
  }
  if (vehicle.insuranceVerification !== 'verified') {
    reasons.push('Vehicle insurance verification is incomplete.');
  }
  if (vehicle.registrationVerification !== 'verified') {
    reasons.push('Vehicle registration verification is incomplete.');
  }
  if (vehicle.capacity < booking.passengerCount) {
    reasons.push(
      `Vehicle capacity (${vehicle.capacity}) is below passenger count (${booking.passengerCount}).`
    );
  }
  if (booking.accessibilityRequired && !vehicle.accessibilityFeatures.trim()) {
    reasons.push('Booking requires accessibility features not listed on this vehicle.');
  }

  const targetStartMs = new Date(booking.pickupAtUtc).getTime();
  const targetDuration = booking.estimatedDurationMinutes || defaultDurationMinutes;

  for (const other of existingBookings) {
    if (other.id === booking.id) continue;
    if (!BLOCKING_SCHEDULE_STATUSES.includes(other.status)) continue;

    const otherStartMs = new Date(other.pickupAtUtc).getTime();
    const otherDuration = other.estimatedDurationMinutes || defaultDurationMinutes;
    const overlaps = checkTimeWindowsOverlap(
      targetStartMs,
      targetDuration,
      otherStartMs,
      otherDuration,
      bufferMinutes
    );

    if (!overlaps) continue;

    if (other.assignedDriverId === driver.id) {
      reasons.push(
        `Driver scheduling conflict with ${other.reference} (includes ${bufferMinutes}m operational buffer).`
      );
    }
    if (other.assignedVehicleId === vehicle.id) {
      reasons.push(
        `Vehicle scheduling conflict with ${other.reference} (includes ${bufferMinutes}m operational buffer).`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

export function estimateBookingPriceCents(params: {
  serviceType: ServiceType;
  vehicleCategory: VehicleCategory;
  stopsCount: number;
  estimatedDurationMinutes: number;
  pricingRules: PricingRule[];
}): number {
  const rule = params.pricingRules.find(
    (r) => r.vehicleCategory === params.vehicleCategory && r.active
  );
  if (!rule) {
    const fallback: Record<VehicleCategory, number> = {
      sedan: 9500,
      suv: 12500,
      minivan: 13500,
      passenger_van: 21500,
    };
    return fallback[params.vehicleCategory] + params.stopsCount * 2000;
  }

  if (params.serviceType === 'airport_transfer') {
    return rule.airportTransferFlatCents + params.stopsCount * rule.additionalStopCents;
  }
  if (params.serviceType === 'long_distance_transportation') {
    return rule.baseFareCents + rule.hourlyRateCents * 2 + params.stopsCount * rule.additionalStopCents;
  }
  if (params.serviceType === 'group_transportation') {
    const hours = Math.max(2, Math.ceil(params.estimatedDurationMinutes / 60));
    return rule.hourlyRateCents * hours + params.stopsCount * rule.additionalStopCents;
  }

  const durationHours = Math.max(1, params.estimatedDurationMinutes / 60);
  const computed = Math.round(
    rule.baseFareCents +
      rule.hourlyRateCents * Math.max(0.5, durationHours - 0.5) +
      params.stopsCount * rule.additionalStopCents
  );
  return Math.max(rule.baseFareCents, computed);
}

export function formatCurrencyCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return 'Pending quote';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function getDateKeyInTimezone(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE
): string {
  const date = new Date(isoUtc);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function formatDateTimeET(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE
): string {
  const date = new Date(isoUtc);
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function formatDateET(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE
): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(isoUtc));
}

export function formatTimeET(
  isoUtc: string,
  timeZone: string = DEFAULT_TIMEZONE
): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoUtc));
}

export interface OpsDashboardMetrics {
  todaysBookings: number;
  upcomingBookings: number;
  unassignedBookings: number;
  activeTrips: number;
  completedTrips: number;
  availableDrivers: number;
  availableVehicles: number;
  pendingApplications: number;
  quotedRevenueCents: number;
}

export function computeOpsMetrics(params: {
  bookings: Booking[];
  drivers: Driver[];
  vehicles: Vehicle[];
  applications: PartnerApplication[];
  referenceNowIso: string;
  timeZone?: string;
}): OpsDashboardMetrics {
  const tz = params.timeZone || DEFAULT_TIMEZONE;
  const todayKey = getDateKeyInTimezone(params.referenceNowIso, tz);
  const nowMs = new Date(params.referenceNowIso).getTime();

  let todaysBookings = 0;
  let upcomingBookings = 0;
  let unassignedBookings = 0;
  let activeTrips = 0;
  let completedTrips = 0;
  let quotedRevenueCents = 0;

  for (const booking of params.bookings) {
    const bDateKey = getDateKeyInTimezone(booking.pickupAtUtc, tz);
    const bMs = new Date(booking.pickupAtUtc).getTime();

    if (bDateKey === todayKey && booking.status !== 'cancelled') {
      todaysBookings += 1;
    }
    if (
      bMs > nowMs &&
      booking.status !== 'completed' &&
      booking.status !== 'cancelled' &&
      booking.status !== 'no_show'
    ) {
      upcomingBookings += 1;
    }
    if (
      UNASSIGNED_ELIGIBLE_STATUSES.includes(booking.status) &&
      (!booking.assignedDriverId || !booking.assignedVehicleId)
    ) {
      unassignedBookings += 1;
    }
    if (ACTIVE_TRIP_STATUSES.includes(booking.status)) {
      activeTrips += 1;
    }
    if (booking.status === 'completed') {
      completedTrips += 1;
    }
    if (booking.status !== 'cancelled' && booking.status !== 'no_show') {
      quotedRevenueCents += booking.quotedPriceCents ?? booking.estimatedPriceCents;
    }
  }

  return {
    todaysBookings,
    upcomingBookings,
    unassignedBookings,
    activeTrips,
    completedTrips,
    availableDrivers: params.drivers.filter(
      (d) => d.status === 'active' && d.isAvailable
    ).length,
    availableVehicles: params.vehicles.filter((v) => v.status === 'available').length,
    pendingApplications: params.applications.filter(
      (a) => a.status === 'submitted' || a.status === 'under_review'
    ).length,
    quotedRevenueCents,
  };
}

export function computeBusinessMetrics(
  bookings: Booking[],
  organizationId: string,
  referenceNowIso: string
) {
  const orgBookings = bookings.filter((b) => b.organizationId === organizationId);
  const nowMs = new Date(referenceNowIso).getTime();

  return {
    upcomingTrips: orgBookings.filter(
      (b) =>
        new Date(b.pickupAtUtc).getTime() >= nowMs &&
        !['completed', 'cancelled', 'no_show'].includes(b.status)
    ).length,
    pendingRequests: orgBookings.filter((b) =>
      ['requested', 'quoted'].includes(b.status)
    ).length,
    confirmedBookings: orgBookings.filter((b) =>
      [
        'confirmed',
        'dispatching',
        'assigned',
        'driver_en_route',
        'arrived_at_pickup',
        'passenger_onboard',
      ].includes(b.status)
    ).length,
    completedTrips: orgBookings.filter((b) => b.status === 'completed').length,
    totalTrips: orgBookings.length,
  };
}

export interface NewBookingInput {
  organizationId: string;
  requestedByName: string;
  requestedByEmail: string;
  requestedByPhone: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail: string;
  serviceType: ServiceType;
  pickupAddress: string;
  dropoffAddress: string;
  pickupDate: string;
  pickupTime: string;
  passengerCount: number;
  requestedVehicleCategory: VehicleCategory;
  flightNumber?: string;
}

export function validateNewBookingInput(
  input: NewBookingInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.organizationId.trim()) errors.organizationId = 'Select a business organization.';
  if (!input.requestedByName.trim()) errors.requestedByName = 'Booking contact name is required.';
  if (!input.passengerName.trim()) errors.passengerName = 'Passenger name is required.';
  if (!input.passengerPhone.trim()) errors.passengerPhone = 'Passenger phone is required.';
  if (!input.pickupAddress.trim()) errors.pickupAddress = 'Pickup address is required.';
  if (!input.dropoffAddress.trim()) errors.dropoffAddress = 'Drop-off address is required.';
  if (!input.pickupDate.trim()) errors.pickupDate = 'Pickup date is required.';
  if (!input.pickupTime.trim()) errors.pickupTime = 'Pickup time is required.';
  if (!Number.isFinite(input.passengerCount) || input.passengerCount < 1 || input.passengerCount > 14) {
    errors.passengerCount = 'Passenger count must be between 1 and 14.';
  }
  if (input.requestedByEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.requestedByEmail.trim())) {
    errors.requestedByEmail = 'Enter a valid booking contact email.';
  }
  if (input.passengerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.passengerEmail.trim())) {
    errors.passengerEmail = 'Enter a valid passenger email.';
  }

  return errors;
}

export function generateBookingReference(existingBookings: Booking[]): string {
  const maxNum = existingBookings.reduce((max, b) => {
    const match = b.reference.match(/LR-\d{4}-(\d+)/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 1000);
  const year = new Date().getUTCFullYear();
  return `LR-${year}-${String(maxNum + 1).padStart(4, '0')}`;
}

export function buildMapsNavigationUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function getOrgName(organizations: Organization[], orgId: string): string {
  return organizations.find((o) => o.id === orgId)?.name ?? 'Unknown Organization';
}

export function getDriverName(drivers: Driver[], driverId: string | null): string {
  if (!driverId) return 'Unassigned';
  return drivers.find((d) => d.id === driverId)?.fullName ?? 'Unknown Driver';
}

export function getVehicleLabel(vehicles: Vehicle[], vehicleId: string | null): string {
  if (!vehicleId) return 'Unassigned';
  const v = vehicles.find((item) => item.id === vehicleId);
  return v ? `${v.year} ${v.make} ${v.model} (${v.licensePlate})` : 'Unknown Vehicle';
}
