import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { LibertyRideStore } from '../../types/domain';
import {
  BLOCKING_SCHEDULE_STATUSES,
  checkTimeWindowsOverlap,
  formatDateET,
  formatTimeET,
  getDateKeyInTimezone,
  getDriverName,
  getVehicleLabel,
} from '../../lib/validation/rules';
import { BookingStatusBadge, PageHeader, buttonSecondaryClass } from '../ui/Primitives';

type CalendarMode = 'day' | 'week' | 'month';

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function TransportationCalendar({
  store,
  onSelectBooking,
}: {
  store: LibertyRideStore;
  onSelectBooking: (bookingId: string) => void;
}) {
  const tz = store.settings.timezone;
  const [mode, setMode] = useState<CalendarMode>('week');
  const [anchorDate, setAnchorDate] = useState(() => new Date());

  const conflictIds = useMemo(() => {
    const ids = new Set<string>();
    const active = store.bookings.filter((b) => BLOCKING_SCHEDULE_STATUSES.includes(b.status));
    for (let i = 0; i < active.length; i += 1) {
      for (let j = i + 1; j < active.length; j += 1) {
        const a = active[i];
        const b = active[j];
        const sameDriver = a.assignedDriverId && a.assignedDriverId === b.assignedDriverId;
        const sameVehicle = a.assignedVehicleId && a.assignedVehicleId === b.assignedVehicleId;
        if (!sameDriver && !sameVehicle) continue;
        if (
          checkTimeWindowsOverlap(
            Date.parse(a.pickupAtUtc),
            a.estimatedDurationMinutes || store.settings.defaultTripDurationMinutes,
            Date.parse(b.pickupAtUtc),
            b.estimatedDurationMinutes || store.settings.defaultTripDurationMinutes,
            store.settings.dispatchBufferMinutes
          )
        ) {
          ids.add(a.id);
          ids.add(b.id);
        }
      }
    }
    return ids;
  }, [store.bookings, store.settings.defaultTripDurationMinutes, store.settings.dispatchBufferMinutes]);

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, typeof store.bookings>();
    for (const b of store.bookings) {
      const key = getDateKeyInTimezone(b.pickupAtUtc, tz);
      const list = map.get(key) ?? [];
      list.push(b);
      list.sort((x, y) => Date.parse(x.pickupAtUtc) - Date.parse(y.pickupAtUtc));
      map.set(key, list);
    }
    return map;
  }, [store.bookings, tz]);

  const anchorKey = getDateKeyInTimezone(anchorDate.toISOString(), tz);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(anchorDate, i - 1));
  }, [anchorDate]);

  const monthDays = useMemo(() => {
    const year = anchorDate.getUTCFullYear();
    const month = anchorDate.getUTCMonth();
    const first = new Date(Date.UTC(year, month, 1, 12));
    const startOffset = first.getUTCDay();
    return Array.from({ length: 35 }, (_, i) => addDays(first, i - startOffset));
  }, [anchorDate]);

  const shift = (dir: -1 | 1) => {
    setAnchorDate((prev) =>
      addDays(prev, mode === 'day' ? dir : mode === 'week' ? dir * 7 : dir * 30)
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transportation Calendar"
        description={`Scheduled trips, assignments, unassigned gaps, and conflicts · Timezone: ${tz}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-100 p-1 rounded-md">
              {(['day', 'week', 'month'] as CalendarMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors cursor-pointer ${
                    mode === m
                      ? 'bg-white text-[#0B172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B172A]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shift(-1)}
                aria-label="Previous period"
                className={`${buttonSecondaryClass} p-2`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(new Date())}
                className={`${buttonSecondaryClass} py-1.5 px-3 text-xs`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shift(1)}
                aria-label="Next period"
                className={`${buttonSecondaryClass} p-2`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        }
      />

      {mode === 'day' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              {formatDateET(anchorDate.toISOString(), tz)}
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {(bookingsByDay.get(anchorKey) ?? []).length} bookings
            </span>
          </div>
          {(bookingsByDay.get(anchorKey) ?? []).length === 0 ? (
            <p className="px-5 py-10 text-sm text-slate-500 text-center">
              No scheduled trips on this date.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {(bookingsByDay.get(anchorKey) ?? []).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBooking(b.id)}
                  className="w-full text-left px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#0B172A] w-20 shrink-0 pt-0.5">
                      {formatTimeET(b.pickupAtUtc, tz)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B172A]">
                        {b.reference} · {b.passengerName}
                        {conflictIds.has(b.id) && (
                          <span className="ml-2 text-xs text-red-600 font-medium">Conflict</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {b.pickupAddress} → {b.dropoffAddress}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Driver: {getDriverName(store.drivers, b.assignedDriverId)} · Vehicle:{' '}
                        {b.assignedVehicleId ? getVehicleLabel(store.vehicles, b.assignedVehicleId) : 'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {mode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const key = getDateKeyInTimezone(day.toISOString(), tz);
            const items = bookingsByDay.get(key) ?? [];
            const isToday = key === getDateKeyInTimezone(new Date().toISOString(), tz);
            return (
              <div
                key={key}
                className={`bg-white border rounded-lg p-3 min-h-[220px] flex flex-col gap-2 ${
                  isToday ? 'border-[#2563EB]' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className={`text-xs font-semibold ${isToday ? 'text-[#2563EB]' : 'text-[#0B172A]'}`}>
                    {formatDateET(day.toISOString(), tz)}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2 flex-1">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-3">No trips</p>
                  ) : (
                    items.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelectBooking(b.id)}
                        className={`w-full text-left p-2 rounded border text-[11px] transition-colors cursor-pointer ${
                          conflictIds.has(b.id)
                            ? 'bg-red-50 border-red-200'
                            : !b.assignedDriverId && b.status !== 'cancelled'
                              ? 'bg-amber-50/70 border-amber-200 hover:border-amber-300'
                              : 'bg-slate-50 border-slate-200 hover:border-[#2563EB]'
                        }`}
                      >
                        <p className="font-mono font-semibold text-[#0B172A] tabular-nums">
                          {formatTimeET(b.pickupAtUtc, tz)}
                        </p>
                        <p className="font-medium text-[#0B172A] truncate mt-0.5">
                          {b.passengerName}
                        </p>
                        <p className="text-slate-500 truncate">
                          {b.assignedDriverId ? getDriverName(store.drivers, b.assignedDriverId) : 'Unassigned'}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'month' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              {new Intl.DateTimeFormat('en-US', {
                month: 'long',
                year: 'numeric',
                timeZone: tz,
              }).format(anchorDate)}
            </h2>
            <span className="text-[11px] text-slate-500">
              Amber = unassigned · Red = conflict
            </span>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="px-2 py-2 text-center">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {monthDays.map((day) => {
              const key = getDateKeyInTimezone(day.toISOString(), tz);
              const items = bookingsByDay.get(key) ?? [];
              const inMonth = day.getUTCMonth() === anchorDate.getUTCMonth();
              return (
                <div
                  key={key}
                  className={`min-h-[96px] p-2 ${inMonth ? 'bg-white' : 'bg-slate-50/70 text-slate-400'}`}
                >
                  <p className="text-[11px] font-mono tabular-nums font-medium mb-1">
                    {day.getUTCDate()}
                  </p>
                  <div className="space-y-1">
                    {items.slice(0, 3).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelectBooking(b.id)}
                        className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] truncate cursor-pointer ${
                          conflictIds.has(b.id)
                            ? 'bg-red-100 text-red-800'
                            : !b.assignedDriverId && b.status !== 'cancelled'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-blue-50 text-blue-800'
                        }`}
                      >
                        {formatTimeET(b.pickupAtUtc, tz)} {b.passengerName}
                      </button>
                    ))}
                    {items.length > 3 && (
                      <p className="text-[10px] text-slate-500 pl-1">+{items.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
