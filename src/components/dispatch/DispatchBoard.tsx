import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { LibertyRideStore } from '../../types/domain';
import {
  ACTIVE_TRIP_STATUSES,
  SERVICE_TYPE_LABELS,
  UNASSIGNED_ELIGIBLE_STATUSES,
  VEHICLE_CATEGORY_LABELS,
  evaluateDispatchAssignment,
  formatDateTimeET,
  getDriverName,
  getOrgName,
  getVehicleLabel,
} from '../../lib/validation/rules';
import {
  BookingStatusBadge,
  DriverStatusBadge,
  PageHeader,
  VehicleStatusBadge,
  buttonPrimaryClass,
  buttonSecondaryClass,
} from '../ui/Primitives';

type MobileTab = 'queue' | 'assign' | 'active';

export function DispatchBoard({
  store,
  initialBookingId,
  onAssign,
  onSelectBooking,
}: {
  store: LibertyRideStore;
  initialBookingId: string | null;
  onAssign: (
    bookingId: string,
    driverId: string,
    vehicleId: string
  ) => { ok: boolean; error?: string };
  onSelectBooking: (bookingId: string) => void;
}) {
  const unassigned = store.bookings
    .filter(
      (b) =>
        UNASSIGNED_ELIGIBLE_STATUSES.includes(b.status) &&
        (!b.assignedDriverId || !b.assignedVehicleId)
    )
    .sort((a, b) => Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc));

  const assigned = store.bookings
    .filter((b) => b.status === 'assigned')
    .sort((a, b) => Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc));

  const activeTrips = store.bookings.filter((b) => ACTIVE_TRIP_STATUSES.includes(b.status));

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    initialBookingId ?? unassigned[0]?.id ?? null
  );
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [mobileTab, setMobileTab] = useState<MobileTab>(initialBookingId ? 'assign' : 'queue');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (initialBookingId) {
      setSelectedBookingId(initialBookingId);
      setMobileTab('assign');
    }
  }, [initialBookingId]);

  const selectedBooking = store.bookings.find((b) => b.id === selectedBookingId) ?? null;
  const selectedDriver = store.drivers.find((d) => d.id === selectedDriverId) ?? null;
  const selectedVehicle = store.vehicles.find((v) => v.id === selectedVehicleId) ?? null;

  const eligibility =
    selectedBooking && selectedDriver && selectedVehicle
      ? evaluateDispatchAssignment({
          booking: selectedBooking,
          driver: selectedDriver,
          vehicle: selectedVehicle,
          existingBookings: store.bookings,
          bufferMinutes: store.settings.dispatchBufferMinutes,
          defaultDurationMinutes: store.settings.defaultTripDurationMinutes,
        })
      : null;

  const handleConfirm = () => {
    if (!selectedBooking || !selectedDriverId || !selectedVehicleId) {
      setFeedback({ type: 'error', text: 'Select a booking, driver, and vehicle first.' });
      return;
    }
    const res = onAssign(selectedBooking.id, selectedDriverId, selectedVehicleId);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Assignment blocked by validation.' });
    } else {
      setFeedback({
        type: 'success',
        text: `Assigned ${selectedDriver?.fullName} & ${selectedVehicle?.licensePlate} to ${selectedBooking.reference}. In-app driver notification queued.`,
      });
      setSelectedDriverId('');
      setSelectedVehicleId('');
      const nextUnassigned = unassigned.find((b) => b.id !== selectedBooking.id);
      setSelectedBookingId(nextUnassigned?.id ?? null);
      setMobileTab(nextUnassigned ? 'queue' : 'active');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manual Dispatch Board"
        description={`Assign eligible drivers & vehicles with capacity, compliance, and ${store.settings.dispatchBufferMinutes}-minute buffer conflict checks.`}
        actions={
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-md">
            <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <span>Automated AI dispatch: Coming Soon (Phase 5)</span>
          </span>
        }
      />

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Mobile Segmented Control (< xl) */}
      <div className="xl:hidden grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {(
          [
            { id: 'queue', label: `Queue (${unassigned.length})` },
            { id: 'assign', label: 'Assign' },
            { id: 'active', label: `Active (${activeTrips.length})` },
          ] as const
        ).map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active ? 'bg-white text-[#0B172A] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Manual Assignment Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Queue Column */}
        <section
          className={`${
            mobileTab === 'queue' ? 'block' : 'hidden'
          } xl:block xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden`}
        >
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              Unassigned Queue ({unassigned.length})
            </h2>
          </div>
          {unassigned.length === 0 ? (
            <p className="px-4 py-8 text-xs text-slate-500 text-center">
              Every active request is currently assigned.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 xl:max-h-[540px] xl:overflow-y-auto">
              {unassigned.map((b) => {
                const active = b.id === selectedBookingId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBookingId(b.id);
                      setFeedback(null);
                      setMobileTab('assign');
                    }}
                    className={`w-full min-h-[44px] text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#2563EB]">
                        {b.reference}
                      </span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#0B172A] truncate">
                      {b.passengerName} · {b.passengerCount} pax
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {b.pickupAddress} → {b.dropoffAddress}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                      {formatDateTimeET(b.pickupAtUtc)} · {VEHICLE_CATEGORY_LABELS[b.requestedVehicleCategory]}
                      {b.accessibilityRequired ? ' · Accessible' : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Assignment Console */}
        <section
          className={`${
            mobileTab === 'assign' ? 'block' : 'hidden'
          } xl:block xl:col-span-8 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5`}
        >
          {!selectedBooking ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#0B172A]">Select a booking to dispatch</p>
              <p className="mt-1 text-xs text-slate-500">
                Choose an unassigned request from the queue or click reassign on an upcoming trip.
              </p>
              <button
                type="button"
                onClick={() => setMobileTab('queue')}
                className={`${buttonSecondaryClass} mt-4 xl:hidden`}
              >
                Open Queue
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-[#2563EB]">
                    {selectedBooking.reference} · {SERVICE_TYPE_LABELS[selectedBooking.serviceType]}
                  </p>
                  <h2 className="text-lg font-semibold text-[#0B172A] mt-0.5">
                    {selectedBooking.passengerName}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {getOrgName(store.organizations, selectedBooking.organizationId)} ·{' '}
                    {selectedBooking.passengerCount} passengers ·{' '}
                    {VEHICLE_CATEGORY_LABELS[selectedBooking.requestedVehicleCategory]}
                    {selectedBooking.accessibilityRequired ? ' · Accessibility required' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectBooking(selectedBooking.id)}
                  className={`${buttonSecondaryClass} text-xs px-3`}
                >
                  View details
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <div>
                  <p className="text-slate-500">
                    Pickup ({formatDateTimeET(selectedBooking.pickupAtUtc)})
                  </p>
                  <p className="font-medium text-[#0B172A] mt-0.5 break-words">
                    {selectedBooking.pickupAddress}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">
                    Drop-off ({selectedBooking.estimatedDurationMinutes}m est. +{' '}
                    {store.settings.dispatchBufferMinutes}m buffer)
                  </p>
                  <p className="font-medium text-[#0B172A] mt-0.5 break-words">
                    {selectedBooking.dropoffAddress}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Step 1: Select Driver */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#0B172A]">
                    1. Select eligible driver
                  </h3>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                    {store.drivers.map((d) => {
                      const selected = d.id === selectedDriverId;
                      const eligible =
                        (d.status === 'active' || d.status === 'on_trip' || d.status === 'offline') &&
                        d.licenseVerification === 'verified' &&
                        d.backgroundCheck === 'verified';
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setSelectedDriverId(d.id);
                            if (d.organizationId) {
                              const matchingVeh = store.vehicles.find(
                                (v) => v.defaultDriverId === d.id && v.status === 'available'
                              );
                              if (matchingVeh && !selectedVehicleId) {
                                setSelectedVehicleId(matchingVeh.id);
                              }
                            }
                          }}
                          className={`w-full min-h-[56px] text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/70'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#0B172A] truncate">
                              {d.fullName}
                            </span>
                            <DriverStatusBadge status={d.status} />
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {d.serviceArea}
                            {!eligible ? ' · Compliance incomplete' : ''}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Select Vehicle */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#0B172A]">
                    2. Select eligible vehicle
                  </h3>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                    {store.vehicles.map((v) => {
                      const selected = v.id === selectedVehicleId;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVehicleId(v.id)}
                          className={`w-full min-h-[56px] text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/70'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#0B172A] truncate">
                              {v.year} {v.make} {v.model}
                            </span>
                            <VehicleStatusBadge status={v.status} />
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                            {v.licensePlate} · {VEHICLE_CATEGORY_LABELS[v.category]} · {v.capacity} pax
                            {v.accessibilityFeatures ? ' · Accessible' : ''}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {eligibility && (
                <div
                  className={`p-3.5 rounded-lg border text-xs ${
                    eligibility.eligible
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {eligibility.eligible ? (
                    <p className="font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      All eligibility, capacity, compliance, and scheduling buffer checks passed.
                    </p>
                  ) : (
                    <ul className="space-y-1 list-disc list-inside">
                      {eligibility.reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={
                    !selectedDriverId ||
                    !selectedVehicleId ||
                    (eligibility !== null && !eligibility.eligible)
                  }
                  onClick={handleConfirm}
                  className={`${buttonPrimaryClass} w-full sm:w-auto`}
                >
                  Confirm manual assignment
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Active & Assigned Trips Monitoring */}
      <div
        className={`${
          mobileTab === 'active' ? 'grid' : 'hidden'
        } xl:grid grid-cols-1 lg:grid-cols-2 gap-5`}
      >
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              Active Trips ({activeTrips.length})
            </h2>
          </div>
          {activeTrips.length === 0 ? (
            <p className="px-5 py-6 text-xs text-slate-500">No trips currently en route.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeTrips.map((b) => (
                <div key={b.id} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectBooking(b.id)}
                      className="text-xs font-semibold text-[#2563EB] font-mono hover:underline cursor-pointer"
                    >
                      {b.reference}
                    </button>
                    <p className="text-xs font-medium text-[#0B172A] truncate">
                      {b.passengerName} · {getDriverName(store.drivers, b.assignedDriverId)}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {getVehicleLabel(store.vehicles, b.assignedVehicleId)}
                    </p>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              Upcoming Assigned Trips ({assigned.length})
            </h2>
          </div>
          {assigned.length === 0 ? (
            <p className="px-5 py-6 text-xs text-slate-500">No upcoming assigned trips.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {assigned.map((b) => (
                <div key={b.id} className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0B172A] truncate">
                      <span className="font-mono text-[#2563EB]">{b.reference}</span> · {b.passengerName}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                      {formatDateTimeET(b.pickupAtUtc)} · {getDriverName(store.drivers, b.assignedDriverId)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBookingId(b.id);
                      setSelectedDriverId(b.assignedDriverId ?? '');
                      setSelectedVehicleId(b.assignedVehicleId ?? '');
                      setFeedback(null);
                      setMobileTab('assign');
                    }}
                    className="min-h-[44px] px-2 text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Reassign
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
