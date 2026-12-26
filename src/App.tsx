import { useEffect, useState } from 'react';
import type {
  ActiveUserRole,
  Booking,
  BookingStatus,
  CustomerInquiry,
  DemoUserSession,
  Driver,
  InquiryStatus,
  LibertyRideStore,
  Organization,
  PlatformSettings,
  PricingRule,
  Vehicle,
} from './types/domain';
import { DEMO_ACCOUNTS } from './lib/demo/seed';
import { getSupabaseConfigStatus } from './lib/supabase/client';
import {
  acceptDriverAssignmentInStore,
  addCustomerInquiry,
  addOrUpdateDriver,
  addOrUpdateOrganization,
  addOrUpdateVehicle,
  approveOrUpdateApplicationInStore,
  assignDispatchInStore,
  createBookingInStore,
  declineDriverAssignmentInStore,
  inviteTeamMemberInStore,
  loadDemoSession,
  loadDemoStore,
  resetDemoStore,
  saveDemoSession,
  saveDemoStore,
  transitionBookingInStore,
  updateInquiryStatus,
  updatePricingRule,
} from './lib/repositories/demoRepository';
import { UNASSIGNED_ELIGIBLE_STATUSES } from './lib/validation/rules';
import {
  canApprovePartnersAndResources,
  canCreateBusinessBooking,
} from './lib/permissions/rbac';
import { AppShell, getPortalNavItems } from './components/layout/AppShell';
import { AuthScreens } from './components/auth/AuthScreens';
import { OpsOverview } from './components/dashboard/OpsOverview';
import { BookingsListView } from './components/bookings/BookingsListView';
import { BookingForm } from './components/bookings/BookingForm';
import { BookingDetailModal } from './components/bookings/BookingDetailModal';
import { DispatchBoard } from './components/dispatch/DispatchBoard';
import { TransportationCalendar } from './components/calendar/TransportationCalendar';
import { DriversModule } from './components/drivers/DriversModule';
import { VehiclesModule } from './components/vehicles/VehiclesModule';
import {
  ApplicationsModule,
  InquiriesModule,
  OrganizationsModule,
  PricingModule,
  ReportsModule,
  SettingsModule,
  TeamModule,
} from './components/dashboard/OpsAdminModules';
import { BusinessPortal } from './components/portals/BusinessPortal';
import { DriverPortal } from './components/portals/DriverPortal';
import { FleetPartnerPortal } from './components/portals/FleetPartnerPortal';
import { useToast } from './components/ui/ToastAndBoundary';

export default function App() {
  const { showToast } = useToast();
  const [store, setStore] = useState<LibertyRideStore>(() => loadDemoStore());
  const [session, setSession] = useState<DemoUserSession | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return DEMO_ACCOUNTS[0];
    }
    return loadDemoSession();
  });
  const [activeView, setActiveView] = useState<string>('overview');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [dispatchBookingId, setDispatchBookingId] = useState<string | null>(null);

  const supabaseStatus = getSupabaseConfigStatus();

  useEffect(() => {
    saveDemoStore(store);
  }, [store]);

  useEffect(() => {
    saveDemoSession(session);
  }, [session]);

  const handleEnterDemo = (account: DemoUserSession) => {
    setSession(account);
    setActiveView('overview');
    setSelectedBookingId(null);
    setDispatchBookingId(null);
    setGlobalSearch('');
  };

  const handleSignOut = () => {
    setSession(null);
    setActiveView('overview');
    setSelectedBookingId(null);
  };

  if (!session) {
    return <AuthScreens onEnterDemo={handleEnterDemo} />;
  }

  const unassignedCount = store.bookings.filter(
    (b) =>
      UNASSIGNED_ELIGIBLE_STATUSES.includes(b.status) &&
      (!b.assignedDriverId || !b.assignedVehicleId)
  ).length;
  const pendingAppsCount = store.partnerApplications.filter(
    (a) => a.status === 'submitted' || a.status === 'under_review'
  ).length;
  const newInquiriesCount = store.inquiries.filter((i) => i.status === 'new').length;

  const navItems = getPortalNavItems(session.portal, {
    unassigned: unassignedCount,
    pendingApps: pendingAppsCount,
    newInquiries: newInquiriesCount,
  });

  const handleCreateBooking = (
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
    > & { quotedPriceCents: number | null }
  ) => {
    const result = createBookingInStore(store, input, session);
    setStore(result.store);
    showToast(`Booking ${result.booking.reference} saved.`);
    return result.booking;
  };

  const handleTransitionStatus = (
    bookingId: string,
    nextStatus: BookingStatus,
    note: string,
    options?: { cancellationReason?: string; quotedPriceCents?: number | null }
  ) => {
    const res = transitionBookingInStore(store, bookingId, nextStatus, session, note, options);
    if (res.ok && res.data) {
      setStore(res.data);
      showToast(`Status updated to ${nextStatus.replaceAll('_', ' ')}.`);
    } else if (!res.ok) {
      showToast(res.error ?? 'Status change blocked.', 'error');
    }
    return res;
  };

  const handleAssignDispatch = (bookingId: string, driverId: string, vehicleId: string) => {
    const res = assignDispatchInStore(store, bookingId, driverId, vehicleId, session);
    if (res.ok && res.data) {
      setStore(res.data);
      showToast('Driver & vehicle assigned.');
    } else if (!res.ok) {
      showToast(res.error ?? 'Assignment blocked.', 'error');
    }
    return res;
  };

  const handleOpenDispatch = (bookingId: string) => {
    setDispatchBookingId(bookingId);
    setActiveView('dispatch');
  };

  const handleSaveDriver = (driver: Driver) => {
    setStore((prev) => addOrUpdateDriver(prev, driver));
    showToast(`Driver ${driver.fullName} saved.`);
  };

  const handleSaveVehicle = (vehicle: Vehicle) => {
    setStore((prev) => addOrUpdateVehicle(prev, vehicle));
    showToast(`Vehicle ${vehicle.licensePlate} saved.`);
  };

  const handleSaveOrg = (org: Organization) => {
    setStore((prev) => addOrUpdateOrganization(prev, org));
    showToast(`Organization ${org.name} saved.`);
  };

  const handleSavePricing = (rule: PricingRule) => {
    setStore((prev) => updatePricingRule(prev, rule));
  };

  const handleUpdateInquiry = (id: string, status: InquiryStatus) => {
    setStore((prev) => updateInquiryStatus(prev, id, status));
  };

  const handleAddInquiry = (inq: Omit<CustomerInquiry, 'id' | 'createdAt' | 'status'>) => {
    setStore((prev) => addCustomerInquiry(prev, inq));
  };

  const handleInvite = (
    email: string,
    fullName: string,
    role: ActiveUserRole,
    orgId: string
  ) => {
    setStore((prev) =>
      inviteTeamMemberInStore(prev, email, fullName, role, orgId, session.fullName)
    );
  };

  const handleSaveSettings = (settings: PlatformSettings) => {
    setStore((prev) => ({ ...prev, settings }));
  };

  const handleResetDemo = () => {
    const fresh = resetDemoStore();
    setStore(fresh);
    showToast('Demo data restored to initial state.', 'info');
  };

  const selectedBooking =
    store.bookings.find((b) => b.id === selectedBookingId) ?? null;

  const canQuickBook =
    session.portal === 'ops' ||
    (session.portal === 'business' && canCreateBusinessBooking(session.activeRole));

  return (
    <AppShell
      session={session}
      activeView={activeView}
      navItems={navItems}
      notifications={store.notifications}
      dataMode={supabaseStatus.dataMode}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onNavigate={setActiveView}
      onSwitchDemoRole={handleEnterDemo}
      onMarkAllNotificationsRead={() =>
        setStore((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
        }))
      }
      onOpenNotificationBooking={(bookingId) => setSelectedBookingId(bookingId)}
      onSignOut={handleSignOut}
      onQuickCreateBooking={
        canQuickBook ? () => setActiveView('new-booking') : undefined
      }
    >
      {/* OPERATIONS PORTAL */}
      {session.portal === 'ops' && (
        <>
          {activeView === 'overview' && (
            <OpsOverview
              store={store}
              onNavigate={setActiveView}
              onSelectBooking={setSelectedBookingId}
              onOpenDispatchBooking={handleOpenDispatch}
            />
          )}
          {activeView === 'bookings' && (
            <BookingsListView
              title="Bookings"
              description="Search, filter, sort, quote, and inspect all B2B transportation bookings."
              bookings={store.bookings}
              organizations={store.organizations}
              drivers={store.drivers}
              vehicles={store.vehicles}
              globalSearch={globalSearch}
              canCreate={true}
              showOrganizationFilter={true}
              onCreateBooking={() => setActiveView('new-booking')}
              onSelectBooking={setSelectedBookingId}
              onOpenDispatch={handleOpenDispatch}
            />
          )}
          {activeView === 'new-booking' && (
            <BookingForm
              session={session}
              organizations={store.organizations}
              pricingRules={store.pricingRules}
              onCancel={() => setActiveView('bookings')}
              onSubmitBooking={handleCreateBooking}
            />
          )}
          {activeView === 'dispatch' && (
            <DispatchBoard
              store={store}
              initialBookingId={dispatchBookingId}
              onAssign={handleAssignDispatch}
              onSelectBooking={setSelectedBookingId}
            />
          )}
          {activeView === 'calendar' && (
            <TransportationCalendar
              store={store}
              onSelectBooking={setSelectedBookingId}
            />
          )}
          {activeView === 'drivers' && (
            <DriversModule
              drivers={store.drivers}
              organizations={store.organizations}
              canApprove={canApprovePartnersAndResources(session.activeRole)}
              onSaveDriver={handleSaveDriver}
            />
          )}
          {activeView === 'vehicles' && (
            <VehiclesModule
              vehicles={store.vehicles}
              drivers={store.drivers}
              organizations={store.organizations}
              canApprove={canApprovePartnersAndResources(session.activeRole)}
              onSaveVehicle={handleSaveVehicle}
            />
          )}
          {activeView === 'partners' && (
            <OrganizationsModule
              store={store}
              mode="partners"
              onSaveOrg={handleSaveOrg}
            />
          )}
          {activeView === 'organizations' && (
            <OrganizationsModule
              store={store}
              mode="clients"
              onSaveOrg={handleSaveOrg}
            />
          )}
          {activeView === 'applications' && (
            <ApplicationsModule
              store={store}
              onUpdateApplication={(id, status, notes) =>
                setStore((prev) =>
                  approveOrUpdateApplicationInStore(prev, id, status, notes, session)
                )
              }
            />
          )}
          {activeView === 'pricing' && (
            <PricingModule store={store} onSaveRule={handleSavePricing} />
          )}
          {activeView === 'inquiries' && (
            <InquiriesModule
              store={store}
              onUpdateStatus={handleUpdateInquiry}
              onAddInquiry={handleAddInquiry}
            />
          )}
          {activeView === 'reports' && <ReportsModule store={store} />}
          {activeView === 'team' && (
            <TeamModule store={store} onInvite={handleInvite} />
          )}
          {activeView === 'settings' && (
            <SettingsModule
              store={store}
              onSaveSettings={handleSaveSettings}
              onResetDemo={handleResetDemo}
            />
          )}
        </>
      )}

      {/* BUSINESS CLIENT PORTAL */}
      {session.portal === 'business' && (
        <BusinessPortal
          activeView={activeView}
          session={session}
          store={store}
          globalSearch={globalSearch}
          onNavigate={setActiveView}
          onSelectBooking={setSelectedBookingId}
          onSubmitBooking={handleCreateBooking}
        />
      )}

      {/* DRIVER PORTAL */}
      {session.portal === 'driver' && (
        <DriverPortal
          activeView={activeView}
          session={session}
          store={store}
          onAccept={(bookingId) =>
            setStore((prev) =>
              acceptDriverAssignmentInStore(
                prev,
                bookingId,
                session.driverId ?? 'drv-1',
                session
              )
            )
          }
          onDecline={(bookingId, reason) =>
            setStore((prev) =>
              declineDriverAssignmentInStore(
                prev,
                bookingId,
                session.driverId ?? 'drv-1',
                reason,
                session
              )
            )
          }
          onTransitionStatus={handleTransitionStatus}
          onUpdateAvailability={handleSaveDriver}
          onReportIssue={(bookingId, issue) =>
            setStore((prev) => ({
              ...prev,
              bookings: prev.bookings.map((b) =>
                b.id === bookingId ? { ...b, driverIssueReport: issue } : b
              ),
              notifications: [
                {
                  id: `notif-${Date.now()}`,
                  title: 'Driver reported an issue',
                  message: `${session.fullName}: ${issue}`,
                  category: 'driver_update',
                  targetPortal: 'ops',
                  relatedBookingId: bookingId,
                  read: false,
                  createdAt: new Date().toISOString(),
                },
                ...prev.notifications,
              ],
            }))
          }
        />
      )}

      {/* FLEET PARTNER PORTAL */}
      {session.portal === 'fleet' && (
        <FleetPartnerPortal
          activeView={activeView}
          session={session}
          store={store}
          onSaveDriver={handleSaveDriver}
          onSaveVehicle={handleSaveVehicle}
        />
      )}

      {/* Shared Booking Detail Modal */}
      <BookingDetailModal
        booking={selectedBooking}
        session={session}
        organizations={store.organizations}
        drivers={store.drivers}
        vehicles={store.vehicles}
        history={store.statusHistory}
        onClose={() => setSelectedBookingId(null)}
        onTransitionStatus={handleTransitionStatus}
        onOpenDispatch={session.portal === 'ops' ? handleOpenDispatch : undefined}
      />
    </AppShell>
  );
}
