import React from 'react';
import { Plus } from 'lucide-react';
import type { Booking, DemoUserSession, LibertyRideStore } from '../../types/domain';
import {
  computeBusinessMetrics,
  formatCurrencyCents,
  formatDateTimeET,
} from '../../lib/validation/rules';
import { canCreateBusinessBooking } from '../../lib/permissions/rbac';
import { BookingForm } from '../bookings/BookingForm';
import { BookingsListView } from '../bookings/BookingsListView';
import {
  BookingStatusBadge,
  MetricCard,
  PageHeader,
  buttonPrimaryClass,
} from '../ui/Primitives';

export function BusinessPortal({
  activeView,
  session,
  store,
  globalSearch,
  onNavigate,
  onSelectBooking,
  onSubmitBooking,
}: {
  activeView: string;
  session: DemoUserSession;
  store: LibertyRideStore;
  globalSearch: string;
  onNavigate: (view: string) => void;
  onSelectBooking: (bookingId: string) => void;
  onSubmitBooking: (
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
  ) => Booking;
}) {
  const org = store.organizations.find((o) => o.id === session.organizationId);
  const orgBookings = store.bookings.filter((b) => b.organizationId === session.organizationId);
  const orgMembers = store.members.filter((m) => m.organizationId === session.organizationId);
  const canCreate = canCreateBusinessBooking(session.activeRole);

  if (activeView === 'new-booking') {
    if (!canCreate) {
      return (
        <div className="bg-white border border-slate-200 rounded-lg p-8">
          <h2 className="text-lg font-semibold text-[#0B172A]">View-only access</h2>
          <p className="mt-1 text-sm text-slate-600">
            Your Business Viewer role can inspect upcoming trips and history, but cannot submit new transportation requests.
          </p>
        </div>
      );
    }
    return (
      <BookingForm
        session={session}
        organizations={store.organizations}
        pricingRules={store.pricingRules}
        onCancel={() => onNavigate('upcoming')}
        onSubmitBooking={onSubmitBooking}
      />
    );
  }

  if (activeView === 'upcoming') {
    const upcoming = orgBookings.filter(
      (b) => !['completed', 'cancelled', 'no_show'].includes(b.status)
    );
    return (
      <BookingsListView
        title="Upcoming Bookings"
        description={`Active and pending transportation requests for ${org?.name ?? 'your organization'}.`}
        bookings={upcoming}
        organizations={store.organizations}
        drivers={store.drivers}
        vehicles={store.vehicles}
        globalSearch={globalSearch}
        canCreate={canCreate}
        showOrganizationFilter={false}
        onCreateBooking={() => onNavigate('new-booking')}
        onSelectBooking={onSelectBooking}
      />
    );
  }

  if (activeView === 'history') {
    const history = orgBookings.filter((b) =>
      ['completed', 'cancelled', 'no_show'].includes(b.status)
    );
    return (
      <BookingsListView
        title="Booking History"
        description="Completed and cancelled trips scoped strictly to your authorized organization."
        bookings={history}
        organizations={store.organizations}
        drivers={store.drivers}
        vehicles={store.vehicles}
        globalSearch={globalSearch}
        canCreate={canCreate}
        showOrganizationFilter={false}
        onCreateBooking={() => onNavigate('new-booking')}
        onSelectBooking={onSelectBooking}
      />
    );
  }

  if (activeView === 'profile') {
    return (
      <div className="space-y-6 max-w-4xl">
        <PageHeader
          title={org?.name ?? 'Organization Profile'}
          description="Organization details and authorized booking team members."
        />
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Organization Type</dt>
              <dd className="font-medium text-[#0B172A] capitalize">
                {org?.type.replaceAll('_', ' ') ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Primary Contact</dt>
              <dd className="font-medium text-[#0B172A]">{org?.contactPerson}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="text-slate-700">{org?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="text-slate-700">{org?.phone}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Billing Address</dt>
              <dd className="text-slate-700">{org?.billingAddress}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0B172A]">Authorized Team Members</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {orgMembers.map((m) => (
              <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#0B172A]">{m.fullName}</p>
                  <p className="text-slate-500">{m.email}</p>
                </div>
                <span className="capitalize text-slate-600 font-medium">
                  {m.role.replaceAll('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-[#0B172A]">Invoices &amp; Billing Statements</h3>
          <p className="mt-1 text-xs text-slate-600">
            Coming Soon (Phase 4) — Monthly consolidated corporate statements and payment tracking will appear here once invoicing is enabled.
          </p>
        </div>
      </div>
    );
  }

  // Overview
  const metrics = computeBusinessMetrics(
    store.bookings,
    session.organizationId,
    new Date().toISOString()
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={org?.name ?? 'Business Client Dashboard'}
        description="Request guest or corporate transfers without requiring passengers to create accounts."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={() => onNavigate('new-booking')}
              className={buttonPrimaryClass}
            >
              <Plus className="w-4 h-4" />
              <span>New transportation request</span>
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Upcoming trips" value={metrics.upcomingTrips} onClick={() => onNavigate('upcoming')} />
        <MetricCard label="Pending requests" value={metrics.pendingRequests} hint="Awaiting quote or confirm" onClick={() => onNavigate('upcoming')} />
        <MetricCard label="Confirmed bookings" value={metrics.confirmedBookings} onClick={() => onNavigate('upcoming')} />
        <MetricCard label="Completed trips" value={metrics.completedTrips} onClick={() => onNavigate('history')} />
      </div>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0B172A]">Recent Organization Bookings</h2>
          <button
            type="button"
            onClick={() => onNavigate('upcoming')}
            className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {orgBookings.slice(0, 6).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBooking(b.id)}
              className="w-full text-left px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B172A]">
                  <span className="font-mono text-xs text-[#2563EB] mr-2">{b.reference}</span>
                  {b.passengerName}
                </p>
                <p className="text-xs text-slate-600 truncate">
                  {b.pickupAddress} → {b.dropoffAddress}
                </p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                  {formatDateTimeET(b.pickupAtUtc)}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs tabular-nums text-[#0B172A]">
                  {formatCurrencyCents(b.quotedPriceCents ?? b.estimatedPriceCents)}
                </span>
                <BookingStatusBadge status={b.status} />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
