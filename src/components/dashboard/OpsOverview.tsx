import React from 'react';
import {
  AlertTriangle,
  Building2,
  Car,
  ClipboardCheck,
  GitBranch,
  Plus,
  UserCheck,
} from 'lucide-react';
import type { LibertyRideStore } from '../../types/domain';
import {
  ACTIVE_TRIP_STATUSES,
  SERVICE_TYPE_LABELS,
  UNASSIGNED_ELIGIBLE_STATUSES,
  computeOpsMetrics,
  formatCurrencyCents,
  formatTimeET,
  getDateKeyInTimezone,
  getDriverName,
  getOrgName,
  getVehicleLabel,
} from '../../lib/validation/rules';
import {
  BookingStatusBadge,
  DriverStatusBadge,
  MetricCard,
  PageHeader,
  VehicleStatusBadge,
  buttonPrimaryClass,
  buttonSecondaryClass,
} from '../ui/Primitives';

export function OpsOverview({
  store,
  onNavigate,
  onSelectBooking,
  onOpenDispatchBooking,
}: {
  store: LibertyRideStore;
  onNavigate: (view: string) => void;
  onSelectBooking: (bookingId: string) => void;
  onOpenDispatchBooking: (bookingId: string) => void;
}) {
  const nowIso = new Date().toISOString();
  const tz = store.settings.timezone;
  const todayKey = getDateKeyInTimezone(nowIso, tz);

  const metrics = computeOpsMetrics({
    bookings: store.bookings,
    drivers: store.drivers,
    vehicles: store.vehicles,
    applications: store.partnerApplications,
    referenceNowIso: nowIso,
    timeZone: tz,
  });

  const todaysSchedule = store.bookings
    .filter((b) => getDateKeyInTimezone(b.pickupAtUtc, tz) === todayKey && b.status !== 'cancelled')
    .sort((a, b) => Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc));

  const needsDispatch = store.bookings
    .filter(
      (b) =>
        UNASSIGNED_ELIGIBLE_STATUSES.includes(b.status) &&
        (!b.assignedDriverId || !b.assignedVehicleId)
    )
    .sort((a, b) => Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc));

  const activeTrips = store.bookings.filter((b) => ACTIVE_TRIP_STATUSES.includes(b.status));
  const recentBookings = [...store.bookings]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description={`Northern Kentucky & Greater Cincinnati dispatch hub · All metrics calculated live in ${tz}`}
        actions={
          <div className="hidden sm:flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('dispatch')}
              className={buttonSecondaryClass}
            >
              <GitBranch className="w-4 h-4" />
              <span>Open dispatch board</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('new-booking')}
              className={buttonPrimaryClass}
            >
              <Plus className="w-4 h-4" />
              <span>Create booking</span>
            </button>
          </div>
        }
      />

      {/* Urgent Unassigned Dispatch Banner */}
      {metrics.unassignedBookings > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-amber-950">
                {metrics.unassignedBookings} unassigned{' '}
                {metrics.unassignedBookings === 1 ? 'booking needs' : 'bookings need'} dispatch
              </p>
              <p className="text-xs text-amber-900/80">
                Review capacity, compliance, and buffer checks before confirming driver assignments.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dispatch')}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-lg bg-amber-900 px-3.5 text-xs font-semibold text-white hover:bg-amber-950 transition-colors cursor-pointer"
          >
            Assign now
          </button>
        </div>
      )}

      {/* Quick Actions Strip — horizontally scrollable on narrow phones */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { label: 'Assign driver', icon: GitBranch, target: 'dispatch' },
          { label: 'Add vehicle', icon: Car, target: 'vehicles' },
          { label: 'Add driver', icon: UserCheck, target: 'drivers' },
          { label: 'Add business client', icon: Building2, target: 'organizations' },
          { label: 'Review applications', icon: ClipboardCheck, target: 'applications' },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => onNavigate(action.target)}
              className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs font-medium text-[#0B172A] bg-white border border-slate-200 rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* 8 Live Computed KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
        <MetricCard
          label="Today's bookings"
          value={metrics.todaysBookings}
          hint={`${activeTrips.length} currently active`}
          onClick={() => onNavigate('calendar')}
        />
        <MetricCard
          label="Upcoming bookings"
          value={metrics.upcomingBookings}
          hint="Scheduled ahead"
          onClick={() => onNavigate('bookings')}
        />
        <MetricCard
          label="Unassigned bookings"
          value={metrics.unassignedBookings}
          hint="Needs dispatch"
          onClick={() => onNavigate('dispatch')}
        />
        <MetricCard
          label="Active trips"
          value={metrics.activeTrips}
          hint="En route or onboard"
          onClick={() => onNavigate('dispatch')}
        />
        <MetricCard
          label="Completed trips"
          value={metrics.completedTrips}
          hint="Demo dataset history"
          onClick={() => onNavigate('reports')}
        />
        <MetricCard
          label="Available drivers"
          value={metrics.availableDrivers}
          hint={`of ${store.drivers.length} total drivers`}
          onClick={() => onNavigate('drivers')}
        />
        <MetricCard
          label="Available vehicles"
          value={metrics.availableVehicles}
          hint={`of ${store.vehicles.length} total vehicles`}
          onClick={() => onNavigate('vehicles')}
        />
        <MetricCard
          label="Pending applications"
          value={metrics.pendingApplications}
          hint="Partner & driver reviews"
          onClick={() => onNavigate('applications')}
        />
      </div>

      {/* Main Two-Column Operations Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Today's Schedule */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0B172A]">Today's Transportation Schedule</h2>
              <p className="text-xs text-slate-500">All pickup times shown in Eastern Time (ET)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Open calendar
            </button>
          </div>
          {todaysSchedule.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-500 text-center">
              No scheduled trips remaining today.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {todaysSchedule.map((b) => (
                <div
                  key={b.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#0B172A] w-16 shrink-0 pt-0.5">
                      {formatTimeET(b.pickupAtUtc, tz)}
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectBooking(b.id)}
                        className="text-sm font-semibold text-[#0B172A] hover:text-[#2563EB] text-left truncate block cursor-pointer"
                      >
                        {b.passengerName} · {b.reference}
                      </button>
                      <p className="text-xs text-slate-600 truncate">
                        {b.pickupAddress} → {b.dropoffAddress}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {getOrgName(store.organizations, b.organizationId)} · {getDriverName(store.drivers, b.assignedDriverId)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-20 sm:pl-0">
                    <BookingStatusBadge status={b.status} />
                    {!b.assignedDriverId && (
                      <button
                        type="button"
                        onClick={() => onOpenDispatchBooking(b.id)}
                        className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Assign
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Trips Requiring Dispatch */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0B172A]">Trips Requiring Dispatch</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {needsDispatch.length} unassigned bookings in queue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dispatch')}
              className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Dispatch board
            </button>
          </div>
          {needsDispatch.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-500 text-center">
              All confirmed trips have been assigned.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {needsDispatch.slice(0, 5).map((b) => (
                <div
                  key={b.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0B172A] truncate">
                      <span className="font-mono text-[#2563EB]">{b.reference}</span> · {b.passengerName}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate mt-0.5">
                      {SERVICE_TYPE_LABELS[b.serviceType]} · {b.passengerCount} pax
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      <span className="font-mono tabular-nums">{formatTimeET(b.pickupAtUtc, tz)}</span>
                      {' · '}
                      {getOrgName(store.organizations, b.organizationId)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDispatchBooking(b.id)}
                    className={`${buttonPrimaryClass} py-1.5 px-3 text-xs`}
                  >
                    Assign
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Availability Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B172A]">Driver Availability</h2>
            <button
              type="button"
              onClick={() => onNavigate('drivers')}
              className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Manage drivers
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {store.drivers.slice(0, 6).map((d) => (
              <div key={d.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B172A] truncate">
                    {d.fullName} <span className="font-normal text-slate-500 font-mono">({d.driverCode})</span>
                  </p>
                  <p className="text-slate-500 truncate">{d.serviceArea}</p>
                </div>
                <DriverStatusBadge status={d.status} />
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B172A]">Vehicle Availability</h2>
            <button
              type="button"
              onClick={() => onNavigate('vehicles')}
              className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Manage fleet
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {store.vehicles.slice(0, 6).map((v) => (
              <div key={v.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B172A] truncate">
                    {v.year} {v.make} {v.model}
                  </p>
                  <p className="text-slate-500 font-mono truncate">
                    {v.licensePlate} · {v.capacity} pax · {getOrgName(store.organizations, v.organizationId)}
                  </p>
                </div>
                <VehicleStatusBadge status={v.status} />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Bookings */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0B172A]">Recent Bookings</h2>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            View all bookings
          </button>
        </div>
        {/* Mobile stacked list */}
        <div className="md:hidden divide-y divide-slate-100">
          {recentBookings.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBooking(b.id)}
              className="w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#2563EB]">{b.reference}</span>
                <BookingStatusBadge status={b.status} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-[#0B172A] truncate">{b.passengerName}</p>
                <span className="font-mono text-xs tabular-nums font-semibold text-[#0B172A] shrink-0">
                  {formatCurrencyCents(b.quotedPriceCents ?? b.estimatedPriceCents)}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {getOrgName(store.organizations, b.organizationId)} ·{' '}
                {b.assignedVehicleId ? getVehicleLabel(store.vehicles, b.assignedVehicleId) : 'Unassigned'}
              </p>
            </button>
          ))}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-5">Reference</th>
                <th className="py-2.5 px-4">Passenger</th>
                <th className="py-2.5 px-4">Organization</th>
                <th className="py-2.5 px-4">Vehicle</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentBookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-5">
                    <button
                      type="button"
                      onClick={() => onSelectBooking(b.id)}
                      className="font-mono font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {b.reference}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 font-medium text-[#0B172A]">{b.passengerName}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {getOrgName(store.organizations, b.organizationId)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {b.assignedVehicleId ? getVehicleLabel(store.vehicles, b.assignedVehicleId) : 'Unassigned'}
                  </td>
                  <td className="py-2.5 px-4">
                    <BookingStatusBadge status={b.status} />
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono tabular-nums font-medium text-[#0B172A]">
                    {formatCurrencyCents(b.quotedPriceCents ?? b.estimatedPriceCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
