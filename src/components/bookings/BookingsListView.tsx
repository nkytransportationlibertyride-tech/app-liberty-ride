import { useMemo, useState } from 'react';
import { ArrowUpDown, MapPin, Plus, Search } from 'lucide-react';
import type {
  Booking,
  BookingStatus,
  Driver,
  Organization,
  Vehicle,
} from '../../types/domain';
import {
  BOOKING_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
  formatCurrencyCents,
  formatDateTimeET,
  getDateKeyInTimezone,
  getDriverName,
  getOrgName,
} from '../../lib/validation/rules';
import {
  BookingStatusBadge,
  EmptyState,
  PageHeader,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';

const QUICK_FILTER_STATUSES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'requested', label: 'Requested' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'assigned', label: 'Assigned' },
  { id: 'driver_en_route', label: 'En Route' },
  { id: 'arrived_at_pickup', label: 'Arrived' },
  { id: 'passenger_onboard', label: 'Onboard' },
  { id: 'completed', label: 'Completed' },
];

export function BookingsListView({
  title,
  description,
  bookings,
  organizations,
  drivers,
  vehicles: _vehicles,
  globalSearch,
  canCreate,
  showOrganizationFilter,
  defaultStatusFilter = 'all',
  onCreateBooking,
  onSelectBooking,
  onOpenDispatch,
}: {
  title: string;
  description: string;
  bookings: Booking[];
  organizations: Organization[];
  drivers: Driver[];
  vehicles: Vehicle[];
  globalSearch: string;
  canCreate: boolean;
  showOrganizationFilter: boolean;
  defaultStatusFilter?: string;
  onCreateBooking: () => void;
  onSelectBooking: (bookingId: string) => void;
  onOpenDispatch?: (bookingId: string) => void;
}) {
  const [search, setSearch] = useState(globalSearch);
  const [statusFilter, setStatusFilter] = useState<string>(defaultStatusFilter);
  const [orgFilter, setOrgFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'pickup_asc' | 'pickup_desc' | 'price_desc'>('pickup_asc');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    const result = bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (orgFilter !== 'all' && b.organizationId !== orgFilter) return false;
      const key = getDateKeyInTimezone(b.pickupAtUtc);
      if (dateFrom && key < dateFrom) return false;
      if (dateTo && key > dateTo) return false;
      if (query) {
        const hay = [
          b.reference,
          b.passengerName,
          b.pickupAddress,
          b.dropoffAddress,
          b.flightNumber,
          getOrgName(organizations, b.organizationId),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'pickup_asc') return Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc);
      if (sortBy === 'pickup_desc') return Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc);
      return (b.quotedPriceCents ?? b.estimatedPriceCents) - (a.quotedPriceCents ?? a.estimatedPriceCents);
    });
  }, [bookings, statusFilter, orgFilter, dateFrom, dateTo, query, sortBy, organizations]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={
          canCreate ? (
            <button type="button" onClick={onCreateBooking} className={buttonPrimaryClass}>
              <Plus className="w-4 h-4" />
              <span>New booking</span>
            </button>
          ) : undefined
        }
      />

      {/* Horizontal Status Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter bookings by status">
        {QUICK_FILTER_STATUSES.map((item) => {
          const active = statusFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusFilter(item.id);
                setPage(1);
              }}
              className={`min-h-[38px] px-3.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'border-[#0B172A] bg-[#0B172A] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ref, passenger, address, flight..."
            aria-label="Filter bookings"
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="hidden md:block lg:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className={inputClass}
          >
            <option value="all">All statuses</option>
            {(Object.keys(BOOKING_STATUS_LABELS) as BookingStatus[]).map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        {showOrganizationFilter && (
          <div className="lg:col-span-2">
            <select
              value={orgFilter}
              onChange={(e) => {
                setOrgFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by organization"
              className={inputClass}
            >
              <option value="all">All clients</option>
              {organizations
                .filter((o) => o.type !== 'internal' && o.type !== 'fleet_partner')
                .map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
            </select>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-4">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className={`${inputClass} font-mono text-xs px-2.5`}
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className={`${inputClass} font-mono text-xs px-2.5`}
          />
        </div>
      </div>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="tabular-nums">
          Showing {paginated.length} of {filtered.length} bookings
        </span>
        <button
          type="button"
          onClick={() =>
            setSortBy((prev) =>
              prev === 'pickup_asc'
                ? 'pickup_desc'
                : prev === 'pickup_desc'
                  ? 'price_desc'
                  : 'pickup_asc'
            )
          }
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#2563EB] cursor-pointer"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>
            Sort:{' '}
            {sortBy === 'pickup_asc'
              ? 'Pickup (Earliest)'
              : sortBy === 'pickup_desc'
                ? 'Pickup (Latest)'
                : 'Highest Price'}
          </span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching bookings"
          description="Try clearing your search or status filter to view all transportation records."
          actionLabel={canCreate ? 'Create booking' : undefined}
          onAction={canCreate ? onCreateBooking : undefined}
        />
      ) : (
        <>
          {/* Mobile Touch-Friendly Card Stack (< md) */}
          <div className="md:hidden space-y-3">
            {paginated.map((b) => {
              const canDispatch =
                Boolean(onOpenDispatch) &&
                !b.assignedDriverId &&
                ['requested', 'quoted', 'confirmed', 'dispatching'].includes(b.status);
              return (
                <article
                  key={b.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectBooking(b.id)}
                        className="font-mono text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        {b.reference}
                      </button>
                      <p className="mt-0.5 text-xs font-mono tabular-nums text-slate-600">
                        {formatDateTimeET(b.pickupAtUtc)}
                      </p>
                    </div>
                    <BookingStatusBadge status={b.status} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#0B172A]">
                      {b.passengerName} · {b.passengerCount} pax
                    </p>
                    <p className="text-xs text-slate-500">
                      {SERVICE_TYPE_LABELS[b.serviceType]}
                      {showOrganizationFilter ? ` · ${getOrgName(organizations, b.organizationId)}` : ''}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 space-y-1">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2563EB] mt-0.5" />
                      <span className="break-words">{b.pickupAddress}</span>
                    </p>
                    <p className="flex items-start gap-1.5 text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" />
                      <span className="break-words">{b.dropoffAddress}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="text-slate-600 truncate">
                      Driver: <strong className="font-medium text-slate-900">{getDriverName(drivers, b.assignedDriverId)}</strong>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#0B172A] shrink-0">
                      {formatCurrencyCents(b.quotedPriceCents ?? b.estimatedPriceCents)}
                    </span>
                  </div>

                  <div className={`grid gap-2 ${canDispatch ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {canDispatch && onOpenDispatch && (
                      <button
                        type="button"
                        onClick={() => onOpenDispatch(b.id)}
                        className={`${buttonPrimaryClass} text-xs`}
                      >
                        Dispatch
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectBooking(b.id)}
                      className={`${buttonSecondaryClass} text-xs`}
                    >
                      Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Data Table (md+) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Reference</th>
                    <th className="py-3 px-4 whitespace-nowrap">Pickup (ET)</th>
                    <th className="py-3 px-4">Passenger &amp; Route</th>
                    {showOrganizationFilter && <th className="py-3 px-4">Organization</th>}
                    <th className="py-3 px-4 whitespace-nowrap">Driver</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Price</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginated.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectBooking(b.id)}
                          className="font-mono text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                        >
                          {b.reference}
                        </button>
                        <p className="text-[11px] text-slate-500">
                          {SERVICE_TYPE_LABELS[b.serviceType]}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-slate-700">
                        {formatDateTimeET(b.pickupAtUtc)}
                      </td>
                      <td className="py-3 px-4 max-w-[260px]">
                        <p className="text-xs font-semibold text-[#0B172A] truncate">
                          {b.passengerName} · {b.passengerCount} pax
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {b.pickupAddress} → {b.dropoffAddress}
                        </p>
                      </td>
                      {showOrganizationFilter && (
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {getOrgName(organizations, b.organizationId)}
                        </td>
                      )}
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {getDriverName(drivers, b.assignedDriverId)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-xs tabular-nums font-medium text-[#0B172A]">
                        {formatCurrencyCents(b.quotedPriceCents ?? b.estimatedPriceCents)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        {onOpenDispatch &&
                          !b.assignedDriverId &&
                          ['requested', 'quoted', 'confirmed', 'dispatching'].includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => onOpenDispatch(b.id)}
                              className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                            >
                              Dispatch
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => onSelectBooking(b.id)}
                          className="text-xs font-medium text-slate-600 hover:text-[#0B172A] cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between text-xs text-slate-600">
              <span className="tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`${buttonSecondaryClass} py-1 px-3 text-xs`}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={`${buttonSecondaryClass} py-1 px-3 text-xs`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
