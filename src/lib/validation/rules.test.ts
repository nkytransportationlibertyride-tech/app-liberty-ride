import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canTransitionBookingStatus,
  checkTimeWindowsOverlap,
  computeBusinessMetrics,
  computeOpsMetrics,
  estimateBookingPriceCents,
  evaluateDispatchAssignment,
  generateBookingReference,
  validateNewBookingInput,
} from './rules';
import {
  canApprovePartnersAndResources,
  canCreateBusinessBooking,
  canDispatchTrips,
  canViewInternalNotes,
  getPortalForRole,
} from '../permissions/rbac';
import type { Booking, Driver, PricingRule, Vehicle } from '../../types/domain';

const baseDriver: Driver = {
  id: 'drv-1',
  driverCode: 'DRV-101',
  profileId: null,
  organizationId: 'org-liberty',
  fullName: 'Marcus Vance',
  phone: '859-555-0101',
  email: 'marcus@example.com',
  status: 'active',
  licenseVerification: 'verified',
  backgroundCheck: 'verified',
  serviceArea: 'Northern KY / CVG',
  isAvailable: true,
  availabilityNotes: '',
  completedTripsCount: 42,
  createdAt: '2026-12-01T12:00:00Z',
  updatedAt: '2026-12-01T12:00:00Z',
};

const baseVehicle: Vehicle = {
  id: 'veh-1',
  vehicleCode: 'VEH-201',
  organizationId: 'org-liberty',
  make: 'Cadillac',
  model: 'Escalade ESV',
  year: 2025,
  color: 'Black',
  licensePlate: 'KY-LR201',
  capacity: 6,
  category: 'suv',
  status: 'available',
  accessibilityFeatures: '',
  insuranceVerification: 'verified',
  registrationVerification: 'verified',
  inspectionExpiresAt: '2027-06-30',
  defaultDriverId: 'drv-1',
  createdAt: '2026-12-01T12:00:00Z',
  updatedAt: '2026-12-01T12:00:00Z',
};

const baseBooking: Booking = {
  id: 'bk-1',
  reference: 'LR-2026-1001',
  organizationId: 'org-hotel-1',
  requestedByName: 'Claire Bennett',
  requestedByEmail: 'claire@hotel.example',
  requestedByPhone: '859-555-0200',
  passengerName: 'Jordan Hale',
  passengerPhone: '513-555-0199',
  passengerEmail: 'jordan@guest.example',
  serviceType: 'airport_transfer',
  pickupAddress: 'CVG Airport Terminal 3',
  dropoffAddress: '10 W Rivercenter Blvd, Covington, KY',
  stops: [],
  pickupAtUtc: '2026-12-26T15:00:00Z',
  estimatedDurationMinutes: 60,
  passengerCount: 3,
  requestedVehicleCategory: 'suv',
  accessibilityRequired: false,
  flightNumber: 'DL1422',
  specialInstructions: '',
  internalNotes: '',
  estimatedPriceCents: 12500,
  quotedPriceCents: 12500,
  currency: 'USD',
  assignedDriverId: null,
  assignedVehicleId: null,
  status: 'confirmed',
  cancellationReason: null,
  driverIssueReport: null,
  createdAt: '2026-12-25T12:00:00Z',
  updatedAt: '2026-12-25T12:00:00Z',
};

test('time window overlap accounts for duration and operational buffer', () => {
  const startA = Date.parse('2026-12-26T15:00:00Z');
  const startB = Date.parse('2026-12-26T16:15:00Z');
  const startC = Date.parse('2026-12-26T16:30:00Z');

  assert.equal(checkTimeWindowsOverlap(startA, 60, startB, 60, 30), true);
  assert.equal(checkTimeWindowsOverlap(startA, 60, startC, 60, 30), false);
});

test('dispatch assignment rejects insufficient capacity, unverified driver, and conflicts', () => {
  const ok = evaluateDispatchAssignment({
    booking: baseBooking,
    driver: baseDriver,
    vehicle: baseVehicle,
    existingBookings: [],
    bufferMinutes: 30,
    defaultDurationMinutes: 60,
  });
  assert.equal(ok.eligible, true);
  assert.equal(ok.reasons.length, 0);

  const overCapacity = evaluateDispatchAssignment({
    booking: { ...baseBooking, passengerCount: 8 },
    driver: baseDriver,
    vehicle: baseVehicle,
    existingBookings: [],
    bufferMinutes: 30,
    defaultDurationMinutes: 60,
  });
  assert.equal(overCapacity.eligible, false);
  assert.match(overCapacity.reasons[0], /capacity/i);

  const unverified = evaluateDispatchAssignment({
    booking: baseBooking,
    driver: { ...baseDriver, status: 'pending', backgroundCheck: 'pending' },
    vehicle: { ...baseVehicle, status: 'pending', insuranceVerification: 'pending' },
    existingBookings: [],
    bufferMinutes: 30,
    defaultDurationMinutes: 60,
  });
  assert.equal(unverified.eligible, false);
  assert.ok(unverified.reasons.length >= 4);

  const conflicting: Booking = {
    ...baseBooking,
    id: 'bk-2',
    reference: 'LR-2026-1002',
    pickupAtUtc: '2026-12-26T15:45:00Z',
    status: 'assigned',
    assignedDriverId: 'drv-1',
    assignedVehicleId: 'veh-1',
  };
  const conflictResult = evaluateDispatchAssignment({
    booking: baseBooking,
    driver: baseDriver,
    vehicle: baseVehicle,
    existingBookings: [conflicting],
    bufferMinutes: 30,
    defaultDurationMinutes: 60,
  });
  assert.equal(conflictResult.eligible, false);
  assert.ok(conflictResult.reasons.some((r) => r.includes('Driver scheduling conflict')));
  assert.ok(conflictResult.reasons.some((r) => r.includes('Vehicle scheduling conflict')));
});

test('booking status transitions respect portal permissions', () => {
  assert.equal(canTransitionBookingStatus('requested', 'confirmed', 'ops'), true);
  assert.equal(canTransitionBookingStatus('assigned', 'driver_en_route', 'driver'), true);
  assert.equal(canTransitionBookingStatus('driver_en_route', 'arrived_at_pickup', 'driver'), true);
  assert.equal(canTransitionBookingStatus('arrived_at_pickup', 'passenger_onboard', 'driver'), true);
  assert.equal(canTransitionBookingStatus('driver_en_route', 'passenger_onboard', 'driver'), false);
  assert.equal(canTransitionBookingStatus('passenger_onboard', 'completed', 'driver'), true);
  assert.equal(canTransitionBookingStatus('driver_en_route', 'arrived_at_pickup', 'ops'), true);
  assert.equal(canTransitionBookingStatus('confirmed', 'arrived_at_pickup', 'ops'), false);
  assert.equal(canTransitionBookingStatus('requested', 'arrived_at_pickup', 'driver'), false);
  assert.equal(canTransitionBookingStatus('requested', 'completed', 'driver'), false);
  assert.equal(canTransitionBookingStatus('requested', 'assigned', 'business'), false);
});

test('arrived_at_pickup blocks overlapping driver and vehicle assignments', () => {
  const arrivedBooking: Booking = {
    ...baseBooking,
    id: 'bk-arrived',
    reference: 'LR-2026-1009',
    pickupAtUtc: '2026-12-26T15:30:00Z',
    status: 'arrived_at_pickup',
    assignedDriverId: 'drv-1',
    assignedVehicleId: 'veh-1',
  };
  const check = evaluateDispatchAssignment({
    booking: baseBooking,
    driver: baseDriver,
    vehicle: baseVehicle,
    existingBookings: [arrivedBooking],
    bufferMinutes: 30,
    defaultDurationMinutes: 60,
  });
  assert.equal(check.eligible, false);
  assert.ok(check.reasons.some((r) => r.includes('Driver scheduling conflict')));
  assert.ok(check.reasons.some((r) => r.includes('Vehicle scheduling conflict')));
});

test('RBAC separates platform ops, business, driver, and fleet partner roles', () => {
  assert.equal(getPortalForRole('operations_manager'), 'ops');
  assert.equal(getPortalForRole('business_booker'), 'business');
  assert.equal(getPortalForRole('driver'), 'driver');
  assert.equal(getPortalForRole('fleet_partner_admin'), 'fleet');

  assert.equal(canDispatchTrips('dispatcher'), true);
  assert.equal(canDispatchTrips('business_admin'), false);
  assert.equal(canApprovePartnersAndResources('fleet_partner_admin'), false);
  assert.equal(canViewInternalNotes('business_booker'), false);
  assert.equal(canCreateBusinessBooking('business_viewer'), false);
  assert.equal(canCreateBusinessBooking('business_booker'), true);
});

test('pricing estimator computes integer cents accurately', () => {
  const rules: PricingRule[] = [
    {
      id: 'pr-suv',
      vehicleCategory: 'suv',
      label: 'SUV',
      baseFareCents: 9500,
      perMileCents: 375,
      hourlyRateCents: 11500,
      airportTransferFlatCents: 12500,
      additionalStopCents: 2500,
      waitingMinuteCents: 150,
      partnerPayoutPercent: 72,
      active: true,
    },
  ];
  assert.equal(
    estimateBookingPriceCents({
      serviceType: 'airport_transfer',
      vehicleCategory: 'suv',
      stopsCount: 2,
      estimatedDurationMinutes: 60,
      pricingRules: rules,
    }),
    17500
  );
});

test('validation rejects missing required booking fields and bad email', () => {
  const errs = validateNewBookingInput({
    organizationId: '',
    requestedByName: '',
    requestedByEmail: 'not-an-email',
    requestedByPhone: '',
    passengerName: '',
    passengerPhone: '',
    passengerEmail: '',
    serviceType: 'airport_transfer',
    pickupAddress: '',
    dropoffAddress: '',
    pickupDate: '',
    pickupTime: '',
    passengerCount: 0,
    requestedVehicleCategory: 'sedan',
  });
  assert.ok(errs.organizationId);
  assert.ok(errs.requestedByEmail);
  assert.ok(errs.passengerName);
  assert.ok(errs.passengerCount);
});

test('booking reference increments monotonically and KPI calculations are dynamic', () => {
  const nextRef = generateBookingReference([baseBooking]);
  assert.match(nextRef, /LR-\d{4}-1002$/);

  const metrics = computeOpsMetrics({
    bookings: [
      baseBooking,
      { ...baseBooking, id: 'bk-2', status: 'driver_en_route', assignedDriverId: 'drv-1', assignedVehicleId: 'veh-1' },
      { ...baseBooking, id: 'bk-3', status: 'completed', quotedPriceCents: 15000 },
    ],
    drivers: [baseDriver],
    vehicles: [baseVehicle],
    applications: [],
    referenceNowIso: '2026-12-26T12:00:00Z',
  });
  assert.equal(metrics.todaysBookings, 3);
  assert.equal(metrics.unassignedBookings, 1);
  assert.equal(metrics.activeTrips, 1);
  assert.equal(metrics.completedTrips, 1);
  assert.equal(metrics.availableDrivers, 1);
  assert.equal(metrics.quotedRevenueCents, 40000);

  const biz = computeBusinessMetrics([baseBooking], 'org-hotel-1', '2026-12-26T12:00:00Z');
  assert.equal(biz.upcomingTrips, 1);
  assert.equal(biz.confirmedBookings, 1);
});
