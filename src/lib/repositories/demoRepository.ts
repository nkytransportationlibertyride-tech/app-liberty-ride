import type {
  ActiveUserRole,
  ApplicationStatus,
  Booking,
  BookingStatus,
  CustomerInquiry,
  DemoUserSession,
  Driver,
  InquiryStatus,
  LibertyRideStore,
  Organization,
  PartnerApplication,
  PricingRule,
  Vehicle,
} from '../../types/domain';
import { createSeedStore } from '../demo/seed';
import {
  canTransitionBookingStatus,
  estimateBookingPriceCents,
  evaluateDispatchAssignment,
  generateBookingReference,
} from '../validation/rules';

const STORAGE_KEY = 'liberty_ride_demo_store_v1';
const SESSION_KEY = 'liberty_ride_demo_session_v1';

export interface RepositoryResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function loadDemoStore(): LibertyRideStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedStore();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as LibertyRideStore;
  } catch {
    return createSeedStore();
  }
}

export function saveDemoStore(store: LibertyRideStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function resetDemoStore(): LibertyRideStore {
  const seed = createSeedStore();
  saveDemoStore(seed);
  return seed;
}

export function loadDemoSession(): DemoUserSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as DemoUserSession) : null;
  } catch {
    return null;
  }
}

export function saveDemoSession(session: DemoUserSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function createBookingInStore(
  store: LibertyRideStore,
  input: Omit<
    Booking,
    | 'id'
    | 'reference'
    | 'currency'
    | 'assignedDriverId'
    | 'assignedVehicleId'
    | 'status'
    | 'cancellationReason'
    | 'driverIssueReport'
    | 'createdAt'
    | 'updatedAt'
    | 'estimatedPriceCents'
  > & { quotedPriceCents: number | null },
  actor: DemoUserSession
): { store: LibertyRideStore; booking: Booking } {
  const now = new Date().toISOString();
  const estimatedPriceCents = estimateBookingPriceCents({
    serviceType: input.serviceType,
    vehicleCategory: input.requestedVehicleCategory,
    stopsCount: input.stops.length,
    estimatedDurationMinutes: input.estimatedDurationMinutes,
    pricingRules: store.pricingRules,
  });

  // Business clients can only create 'requested' bookings and cannot set their own price
  const isOps = actor.portal === 'ops';
  const booking: Booking = {
    ...input,
    id: `bk-${Date.now()}`,
    reference: generateBookingReference(store.bookings),
    estimatedPriceCents,
    quotedPriceCents: isOps ? input.quotedPriceCents : null,
    internalNotes: isOps ? input.internalNotes : '',
    currency: 'USD',
    assignedDriverId: null,
    assignedVehicleId: null,
    status: isOps && input.quotedPriceCents !== null ? 'confirmed' : 'requested',
    cancellationReason: null,
    driverIssueReport: null,
    createdAt: now,
    updatedAt: now,
  };

  const nextStore: LibertyRideStore = {
    ...store,
    bookings: [booking, ...store.bookings],
    statusHistory: [
      {
        id: `hist-${Date.now()}`,
        bookingId: booking.id,
        fromStatus: null,
        toStatus: booking.status,
        changedBy: actor.fullName,
        changedByRole: actor.title,
        note:
          actor.portal === 'business'
            ? 'Transportation request submitted via Business Client Portal.'
            : 'Booking created via Operations Dashboard.',
        timestamp: now,
      },
      ...store.statusHistory,
    ],
    notifications: [
      {
        id: `notif-${Date.now()}`,
        title: `New booking ${booking.reference}`,
        message: `${booking.passengerName} · ${booking.pickupAddress} to ${booking.dropoffAddress}.`,
        category: 'booking_request',
        targetPortal: 'ops',
        relatedBookingId: booking.id,
        read: false,
        createdAt: now,
      },
      ...store.notifications,
    ],
  };

  return { store: nextStore, booking };
}

export function transitionBookingInStore(
  store: LibertyRideStore,
  bookingId: string,
  nextStatus: BookingStatus,
  actor: DemoUserSession,
  note: string,
  options?: { cancellationReason?: string; quotedPriceCents?: number | null }
): RepositoryResult<LibertyRideStore> {
  const existing = store.bookings.find((b) => b.id === bookingId);
  if (!existing) return { ok: false, error: 'Booking not found.' };

  if (
    actor.portal === 'business' &&
    nextStatus !== 'cancelled'
  ) {
    return { ok: false, error: 'Business users cannot change internal operational statuses.' };
  }

  if (
    actor.portal !== 'business' &&
    !canTransitionBookingStatus(existing.status, nextStatus, actor.portal)
  ) {
    return {
      ok: false,
      error: `Transition from ${existing.status} to ${nextStatus} is not permitted for this role.`,
    };
  }

  const now = new Date().toISOString();
  const updatedBookings = store.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: nextStatus,
          quotedPriceCents:
            options?.quotedPriceCents !== undefined && actor.portal === 'ops'
              ? options.quotedPriceCents
              : b.quotedPriceCents,
          cancellationReason:
            nextStatus === 'cancelled'
              ? options?.cancellationReason ?? (note || 'Cancelled by user')
              : b.cancellationReason,
          updatedAt: now,
        }
      : b
  );

  // Sync driver & vehicle operational status when driver moves trip through execution
  let updatedDrivers = store.drivers;
  let updatedVehicles = store.vehicles;
  if (existing.assignedDriverId) {
    if (
      nextStatus === 'driver_en_route' ||
      nextStatus === 'arrived_at_pickup' ||
      nextStatus === 'passenger_onboard'
    ) {
      updatedDrivers = store.drivers.map((d) =>
        d.id === existing.assignedDriverId ? { ...d, status: 'on_trip', isAvailable: false, updatedAt: now } : d
      );
    } else if (nextStatus === 'completed') {
      updatedDrivers = store.drivers.map((d) =>
        d.id === existing.assignedDriverId
          ? {
              ...d,
              status: 'active',
              isAvailable: true,
              completedTripsCount: d.completedTripsCount + 1,
              updatedAt: now,
            }
          : d
      );
    }
  }
  if (existing.assignedVehicleId) {
    if (
      nextStatus === 'driver_en_route' ||
      nextStatus === 'arrived_at_pickup' ||
      nextStatus === 'passenger_onboard'
    ) {
      updatedVehicles = store.vehicles.map((v) =>
        v.id === existing.assignedVehicleId ? { ...v, status: 'on_trip', updatedAt: now } : v
      );
    } else if (nextStatus === 'completed') {
      updatedVehicles = store.vehicles.map((v) =>
        v.id === existing.assignedVehicleId ? { ...v, status: 'available', updatedAt: now } : v
      );
    }
  }

  return {
    ok: true,
    data: {
      ...store,
      bookings: updatedBookings,
      drivers: updatedDrivers,
      vehicles: updatedVehicles,
      statusHistory: [
        {
          id: `hist-${Date.now()}`,
          bookingId,
          fromStatus: existing.status,
          toStatus: nextStatus,
          changedBy: actor.fullName,
          changedByRole: actor.title,
          note: note || `Status updated to ${nextStatus}.`,
          timestamp: now,
        },
        ...store.statusHistory,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title:
            nextStatus === 'cancelled'
              ? `Booking ${existing.reference} cancelled`
              : `${existing.reference} updated`,
          message: `${actor.fullName} changed status to ${nextStatus.replaceAll('_', ' ')}.`,
          category: nextStatus === 'cancelled' ? 'cancellation' : 'driver_update',
          targetPortal: actor.portal === 'driver' ? 'ops' : 'business',
          targetOrgId: existing.organizationId,
          relatedBookingId: existing.id,
          read: false,
          createdAt: now,
        },
        ...store.notifications,
      ],
    },
  };
}

export function assignDispatchInStore(
  store: LibertyRideStore,
  bookingId: string,
  driverId: string,
  vehicleId: string,
  actor: DemoUserSession
): RepositoryResult<LibertyRideStore> {
  if (actor.portal !== 'ops') {
    return { ok: false, error: 'Only Liberty Ride operations staff may dispatch trips.' };
  }

  const booking = store.bookings.find((b) => b.id === bookingId);
  const driver = store.drivers.find((d) => d.id === driverId);
  const vehicle = store.vehicles.find((v) => v.id === vehicleId);

  if (!booking || !driver || !vehicle) {
    return { ok: false, error: 'Select a valid booking, driver, and vehicle.' };
  }

  const check = evaluateDispatchAssignment({
    booking,
    driver,
    vehicle,
    existingBookings: store.bookings,
    bufferMinutes: store.settings.dispatchBufferMinutes,
    defaultDurationMinutes: store.settings.defaultTripDurationMinutes,
  });

  if (!check.eligible) {
    return { ok: false, error: check.reasons[0] };
  }

  const now = new Date().toISOString();
  const nextBookings = store.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          assignedDriverId: driverId,
          assignedVehicleId: vehicleId,
          status: 'assigned' as BookingStatus,
          updatedAt: now,
        }
      : b
  );

  const deactivatedAssignments = store.assignments.map((a) =>
    a.bookingId === bookingId ? { ...a, isActive: false } : a
  );

  return {
    ok: true,
    data: {
      ...store,
      bookings: nextBookings,
      assignments: [
        {
          id: `asg-${Date.now()}`,
          bookingId,
          driverId,
          vehicleId,
          assignedBy: actor.fullName,
          assignedAt: now,
          acceptedAt: null,
          declinedAt: null,
          declineReason: null,
          estimatedDurationMinutes:
            booking.estimatedDurationMinutes || store.settings.defaultTripDurationMinutes,
          bufferMinutes: store.settings.dispatchBufferMinutes,
          isActive: true,
        },
        ...deactivatedAssignments,
      ],
      statusHistory: [
        {
          id: `hist-${Date.now()}`,
          bookingId,
          fromStatus: booking.status,
          toStatus: 'assigned',
          changedBy: actor.fullName,
          changedByRole: actor.title,
          note: `Assigned ${driver.fullName} · ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}).`,
          timestamp: now,
        },
        ...store.statusHistory,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Trip assigned: ${booking.reference}`,
          message: `Pickup for ${booking.passengerName} at ${booking.pickupAddress}.`,
          category: 'assignment',
          targetPortal: 'driver',
          targetDriverId: driverId,
          relatedBookingId: booking.id,
          read: false,
          createdAt: now,
        },
        ...store.notifications,
      ],
    },
  };
}

export function acceptDriverAssignmentInStore(
  store: LibertyRideStore,
  bookingId: string,
  driverId: string,
  actor: DemoUserSession
): LibertyRideStore {
  const now = new Date().toISOString();
  const booking = store.bookings.find((b) => b.id === bookingId);
  return {
    ...store,
    assignments: store.assignments.map((a) =>
      a.bookingId === bookingId && a.driverId === driverId && a.isActive
        ? { ...a, acceptedAt: now }
        : a
    ),
    statusHistory: [
      {
        id: `hist-${Date.now()}`,
        bookingId,
        fromStatus: booking?.status ?? 'assigned',
        toStatus: booking?.status ?? 'assigned',
        changedBy: actor.fullName,
        changedByRole: actor.title,
        note: 'Driver accepted the dispatch assignment.',
        timestamp: now,
      },
      ...store.statusHistory,
    ],
    notifications: [
      {
        id: `notif-${Date.now()}`,
        title: `Assignment accepted`,
        message: `${actor.fullName} accepted ${booking?.reference ?? 'trip'}.`,
        category: 'driver_update',
        targetPortal: 'ops',
        relatedBookingId: bookingId,
        read: false,
        createdAt: now,
      },
      ...store.notifications,
    ],
  };
}

export function declineDriverAssignmentInStore(
  store: LibertyRideStore,
  bookingId: string,
  driverId: string,
  reason: string,
  actor: DemoUserSession
): LibertyRideStore {
  const now = new Date().toISOString();
  const booking = store.bookings.find((b) => b.id === bookingId);
  return {
    ...store,
    bookings: store.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            assignedDriverId: null,
            assignedVehicleId: null,
            status: 'dispatching',
            updatedAt: now,
          }
        : b
    ),
    assignments: store.assignments.map((a) =>
      a.bookingId === bookingId && a.driverId === driverId && a.isActive
        ? { ...a, isActive: false, declinedAt: now, declineReason: reason }
        : a
    ),
    statusHistory: [
      {
        id: `hist-${Date.now()}`,
        bookingId,
        fromStatus: booking?.status ?? 'assigned',
        toStatus: 'dispatching',
        changedBy: actor.fullName,
        changedByRole: actor.title,
        note: `Driver declined assignment: ${reason}`,
        timestamp: now,
      },
      ...store.statusHistory,
    ],
    notifications: [
      {
        id: `notif-${Date.now()}`,
        title: `Assignment declined: ${booking?.reference ?? ''}`,
        message: `${actor.fullName} declined (${reason}). Returned to dispatch queue.`,
        category: 'driver_update',
        targetPortal: 'ops',
        relatedBookingId: bookingId,
        read: false,
        createdAt: now,
      },
      ...store.notifications,
    ],
  };
}

export function approveOrUpdateApplicationInStore(
  store: LibertyRideStore,
  applicationId: string,
  nextStatus: ApplicationStatus,
  reviewNotes: string,
  actor: DemoUserSession
): LibertyRideStore {
  const now = new Date().toISOString();
  const app = store.partnerApplications.find((a) => a.id === applicationId);
  if (!app) return store;

  let organizations = store.organizations;
  let drivers = store.drivers;

  if (nextStatus === 'approved' && app.status !== 'approved') {
    const newOrgId = `org-partner-${Date.now()}`;
    const newOrg: Organization = {
      id: newOrgId,
      name: app.companyName || `${app.applicantName} Transportation`,
      type: 'fleet_partner',
      status: 'active',
      contactPerson: app.applicantName,
      email: app.email,
      phone: app.phone,
      billingAddress: app.serviceArea,
      website: '',
      internalNotes: `Created from approved partner application (${app.applicationType}).`,
      createdAt: now,
      updatedAt: now,
    };
    organizations = [newOrg, ...store.organizations];

    if (app.applicationType === 'independent_driver' || app.applicationType === 'vehicle_owner') {
      const nextDriver: Driver = {
        id: `drv-${Date.now()}`,
        driverCode: `DRV-${101 + store.drivers.length}`,
        profileId: null,
        organizationId: newOrgId,
        fullName: app.applicantName,
        phone: app.phone,
        email: app.email,
        status: 'pending',
        licenseVerification: 'pending',
        backgroundCheck: 'pending',
        serviceArea: app.serviceArea,
        isAvailable: false,
        availabilityNotes: 'Onboarding after application approval. Complete compliance checks before dispatch.',
        completedTripsCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      drivers = [nextDriver, ...store.drivers];
    }
  }

  return {
    ...store,
    organizations,
    drivers,
    partnerApplications: store.partnerApplications.map((a) =>
      a.id === applicationId
        ? {
            ...a,
            status: nextStatus,
            reviewNotes,
            reviewedBy: actor.fullName,
            reviewedAt: now,
          }
        : a
    ),
  };
}

export function addOrUpdateDriver(store: LibertyRideStore, driver: Driver): LibertyRideStore {
  const exists = store.drivers.some((d) => d.id === driver.id);
  return {
    ...store,
    drivers: exists
      ? store.drivers.map((d) => (d.id === driver.id ? driver : d))
      : [driver, ...store.drivers],
  };
}

export function addOrUpdateVehicle(store: LibertyRideStore, vehicle: Vehicle): LibertyRideStore {
  const exists = store.vehicles.some((v) => v.id === vehicle.id);
  return {
    ...store,
    vehicles: exists
      ? store.vehicles.map((v) => (v.id === vehicle.id ? vehicle : v))
      : [vehicle, ...store.vehicles],
  };
}

export function addOrUpdateOrganization(
  store: LibertyRideStore,
  org: Organization
): LibertyRideStore {
  const exists = store.organizations.some((o) => o.id === org.id);
  return {
    ...store,
    organizations: exists
      ? store.organizations.map((o) => (o.id === org.id ? org : o))
      : [org, ...store.organizations],
  };
}

export function updatePricingRule(store: LibertyRideStore, rule: PricingRule): LibertyRideStore {
  return {
    ...store,
    pricingRules: store.pricingRules.map((r) => (r.id === rule.id ? rule : r)),
  };
}

export function updateInquiryStatus(
  store: LibertyRideStore,
  inquiryId: string,
  status: InquiryStatus
): LibertyRideStore {
  return {
    ...store,
    inquiries: store.inquiries.map((inq) =>
      inq.id === inquiryId ? { ...inq, status } : inq
    ),
  };
}

export function addCustomerInquiry(
  store: LibertyRideStore,
  inquiry: Omit<CustomerInquiry, 'id' | 'createdAt' | 'status'>
): LibertyRideStore {
  return {
    ...store,
    inquiries: [
      {
        ...inquiry,
        id: `inq-${Date.now()}`,
        status: 'new',
        createdAt: new Date().toISOString(),
      },
      ...store.inquiries,
    ],
  };
}

export function inviteTeamMemberInStore(
  store: LibertyRideStore,
  email: string,
  fullName: string,
  role: ActiveUserRole,
  organizationId: string,
  invitedBy: string
): LibertyRideStore {
  return {
    ...store,
    invitations: [
      {
        id: `inv-${Date.now()}`,
        email,
        fullName,
        role,
        organizationId,
        invitedBy,
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
      ...store.invitations,
    ],
  };
}

export function submitPartnerApplication(
  store: LibertyRideStore,
  payload: Omit<
    PartnerApplication,
    'id' | 'status' | 'reviewNotes' | 'reviewedBy' | 'reviewedAt' | 'createdAt'
  >
): LibertyRideStore {
  return {
    ...store,
    partnerApplications: [
      {
        ...payload,
        id: `app-${Date.now()}`,
        status: 'submitted',
        reviewNotes: '',
        reviewedBy: null,
        reviewedAt: null,
        createdAt: new Date().toISOString(),
      },
      ...store.partnerApplications,
    ],
  };
}
