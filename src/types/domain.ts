export type PlatformRole =
  | 'super_admin'
  | 'operations_manager'
  | 'dispatcher'
  | 'driver'
  | 'none';

export type OrganizationMemberRole =
  | 'business_admin'
  | 'business_booker'
  | 'business_viewer'
  | 'fleet_partner_admin';

export type ActiveUserRole =
  | 'super_admin'
  | 'operations_manager'
  | 'dispatcher'
  | 'business_admin'
  | 'business_booker'
  | 'business_viewer'
  | 'driver'
  | 'fleet_partner_admin';

export type PortalArea = 'ops' | 'business' | 'driver' | 'fleet';

export type OrganizationType =
  | 'internal'
  | 'hotel'
  | 'corporate'
  | 'senior_living'
  | 'travel_agency'
  | 'fleet_partner'
  | 'other_business';

export type OrganizationStatus = 'pending' | 'active' | 'suspended' | 'inactive';

export type VehicleCategory = 'sedan' | 'suv' | 'minivan' | 'passenger_van';

export type VehicleStatus =
  | 'pending'
  | 'available'
  | 'on_trip'
  | 'maintenance'
  | 'inactive';

export type DriverStatus =
  | 'pending'
  | 'active'
  | 'on_trip'
  | 'offline'
  | 'suspended';

export type VerificationStatus = 'pending' | 'verified' | 'expired' | 'rejected';

export type ServiceType =
  | 'airport_transfer'
  | 'corporate_transportation'
  | 'hotel_guest_transportation'
  | 'executive_transportation'
  | 'senior_living_transportation'
  | 'travel_tourism_transportation'
  | 'long_distance_transportation'
  | 'group_transportation';

export type BookingStatus =
  | 'requested'
  | 'quoted'
  | 'confirmed'
  | 'dispatching'
  | 'assigned'
  | 'driver_en_route'
  | 'arrived_at_pickup'
  | 'passenger_onboard'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type ApplicationType =
  | 'independent_driver'
  | 'vehicle_owner'
  | 'fleet_company'
  | 'transportation_provider';

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected';

export type InquiryStatus = 'new' | 'in_progress' | 'converted' | 'closed';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  title: string;
  platformRole: PlatformRole;
  avatarInitials: string;
  isActive: boolean;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  status: OrganizationStatus;
  contactPerson: string;
  email: string;
  phone: string;
  billingAddress: string;
  website: string;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  profileId: string;
  fullName: string;
  email: string;
  role: OrganizationMemberRole;
  status: 'active' | 'invited' | 'suspended';
  createdAt: string;
}

export interface Driver {
  id: string;
  driverCode: string;
  profileId: string | null;
  organizationId: string;
  fullName: string;
  phone: string;
  email: string;
  status: DriverStatus;
  licenseVerification: VerificationStatus;
  backgroundCheck: VerificationStatus;
  serviceArea: string;
  isAvailable: boolean;
  availabilityNotes: string;
  completedTripsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  id: string;
  vehicleCode: string;
  organizationId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  licensePlate: string;
  capacity: number;
  category: VehicleCategory;
  status: VehicleStatus;
  accessibilityFeatures: string;
  insuranceVerification: VerificationStatus;
  registrationVerification: VerificationStatus;
  inspectionExpiresAt: string;
  defaultDriverId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingLocation {
  id: string;
  bookingId: string;
  sequence: number;
  type: 'pickup' | 'stop' | 'dropoff';
  address: string;
  label?: string;
}

export interface BookingAssignment {
  id: string;
  bookingId: string;
  driverId: string;
  vehicleId: string;
  assignedBy: string;
  assignedAt: string;
  acceptedAt: string | null;
  declinedAt: string | null;
  declineReason: string | null;
  estimatedDurationMinutes: number;
  bufferMinutes: number;
  isActive: boolean;
}

export interface BookingStatusHistoryEntry {
  id: string;
  bookingId: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  changedBy: string;
  changedByRole: string;
  note: string;
  timestamp: string;
}

export interface DispatchOffer {
  id: string;
  bookingId: string;
  driverId: string;
  vehicleId: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  createdAt: string;
  respondedAt: string | null;
  reason?: string;
}

export interface Booking {
  id: string;
  reference: string;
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
  stops: string[];
  pickupAtUtc: string;
  estimatedDurationMinutes: number;
  passengerCount: number;
  requestedVehicleCategory: VehicleCategory;
  accessibilityRequired: boolean;
  flightNumber: string;
  specialInstructions: string;
  internalNotes: string;
  estimatedPriceCents: number;
  quotedPriceCents: number | null;
  currency: 'USD';
  assignedDriverId: string | null;
  assignedVehicleId: string | null;
  status: BookingStatus;
  cancellationReason: string | null;
  driverIssueReport: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerApplication {
  id: string;
  applicantName: string;
  companyName: string;
  email: string;
  phone: string;
  applicationType: ApplicationType;
  vehicleCategory: VehicleCategory | 'mixed_fleet';
  fleetCount: number;
  serviceArea: string;
  additionalInfo: string;
  status: ApplicationStatus;
  reviewNotes: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface CustomerInquiry {
  id: string;
  organizationName: string;
  contactName: string;
  email: string;
  phone: string;
  serviceInterest: ServiceType;
  estimatedMonthlyTrips: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface PricingRule {
  id: string;
  vehicleCategory: VehicleCategory;
  label: string;
  baseFareCents: number;
  perMileCents: number;
  hourlyRateCents: number;
  airportTransferFlatCents: number;
  additionalStopCents: number;
  waitingMinuteCents: number;
  partnerPayoutPercent: number;
  active: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category:
    | 'booking_request'
    | 'booking_confirmation'
    | 'assignment'
    | 'driver_update'
    | 'cancellation'
    | 'application';
  targetPortal: PortalArea | 'all';
  targetOrgId?: string;
  targetDriverId?: string;
  relatedBookingId?: string;
  read: boolean;
  createdAt: string;
}

export interface TeamInvitation {
  id: string;
  email: string;
  fullName: string;
  role: ActiveUserRole;
  organizationId: string;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: string;
}

export interface PlatformSettings {
  timezone: string;
  defaultTripDurationMinutes: number;
  dispatchBufferMinutes: number;
  currency: 'USD';
  companyName: string;
  dispatchPhone: string;
  dispatchEmail: string;
  publicWebsiteUrl: string;
  appUrl: string;
}

export interface DemoUserSession {
  userId: string;
  fullName: string;
  email: string;
  activeRole: ActiveUserRole;
  portal: PortalArea;
  organizationId: string;
  driverId: string | null;
  title: string;
  avatarInitials: string;
}

export interface LibertyRideStore {
  organizations: Organization[];
  members: OrganizationMember[];
  drivers: Driver[];
  vehicles: Vehicle[];
  bookings: Booking[];
  assignments: BookingAssignment[];
  statusHistory: BookingStatusHistoryEntry[];
  dispatchOffers: DispatchOffer[];
  partnerApplications: PartnerApplication[];
  inquiries: CustomerInquiry[];
  pricingRules: PricingRule[];
  notifications: AppNotification[];
  invitations: TeamInvitation[];
  settings: PlatformSettings;
}
