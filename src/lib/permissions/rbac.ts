import type { ActiveUserRole, PortalArea } from '../../types/domain';

export function getPortalForRole(role: ActiveUserRole): PortalArea {
  switch (role) {
    case 'super_admin':
    case 'operations_manager':
    case 'dispatcher':
      return 'ops';
    case 'business_admin':
    case 'business_booker':
    case 'business_viewer':
      return 'business';
    case 'driver':
      return 'driver';
    case 'fleet_partner_admin':
      return 'fleet';
  }
}

export function canAccessPortal(role: ActiveUserRole, portal: PortalArea): boolean {
  return getPortalForRole(role) === portal;
}

export function canManageOperations(role: ActiveUserRole): boolean {
  return role === 'super_admin' || role === 'operations_manager';
}

export function canDispatchTrips(role: ActiveUserRole): boolean {
  return role === 'super_admin' || role === 'operations_manager' || role === 'dispatcher';
}

export function canSetPricingOrConfirm(role: ActiveUserRole): boolean {
  return role === 'super_admin' || role === 'operations_manager' || role === 'dispatcher';
}

export function canManageTeamAndSettings(role: ActiveUserRole): boolean {
  return role === 'super_admin' || role === 'operations_manager';
}

export function canApprovePartnersAndResources(role: ActiveUserRole): boolean {
  return role === 'super_admin' || role === 'operations_manager';
}

export function canCreateBusinessBooking(role: ActiveUserRole): boolean {
  return (
    role === 'super_admin' ||
    role === 'operations_manager' ||
    role === 'dispatcher' ||
    role === 'business_admin' ||
    role === 'business_booker'
  );
}

export function canManageBusinessMembers(role: ActiveUserRole): boolean {
  return role === 'business_admin' || role === 'super_admin' || role === 'operations_manager';
}

export function canViewInternalNotes(role: ActiveUserRole): boolean {
  return role === 'super_admin' || role === 'operations_manager' || role === 'dispatcher';
}

export function canViewSensitiveDriverCompliance(role: ActiveUserRole): boolean {
  return (
    role === 'super_admin' ||
    role === 'operations_manager' ||
    role === 'dispatcher' ||
    role === 'fleet_partner_admin'
  );
}
