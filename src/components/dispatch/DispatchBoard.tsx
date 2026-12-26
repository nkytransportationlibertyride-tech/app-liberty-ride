import React, { useEffect, useState } from 'react';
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
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (initialBookingId) {
      setSelectedBookingId(initialBookingId);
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
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manual Dispatch Board"
        description={`Assign eligible drivers & vehicles with capacity, compliance, and ${store.settings.dispatchBufferMinutes}-minute buffer conflict checks.`}
        actions={
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-md">
            <Info className="w-3.5 h-3.5 text-[#2563EB]" />
            Automated AI dispatch: Coming Soon (Phase 5)
          </span>
        }
      />

      {feedback && (
        <div
          className={`px-4 py-3 rounded-md border text-xs flex items-center gap-2 ${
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

      {/* Main Manual Assignment Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Queue Column */}
        <section className="xl:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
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
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {unassigned.map((b) => {
                const active = b.id === selectedBookingId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedBookingId(b.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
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
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          {!selectedBooking ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#0B172A]">Select a booking to dispatch</p>
              <p className="mt-1 text-xs text-slate-500">
                Choose an unassigned request on the left or click reassign on an upcoming trip below.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#2563EB]">
                    {selectedBooking.reference} · {SERVICE_TYPE_LABELS[selectedBooking.serviceType]}
                  </p>
                  <h2 className="text-lg font-semibold text-[#0B172A] mt-0.5">
                    {selectedBooking.passengerName}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {getOrgName(store.organizations, selectedBooking.organizationId)} ·{' '}
                    {selectedBooking.passengerCount} passengers · Requested{' '}
                    {VEHICLE_CATEGORY_LABELS[selectedBooking.requestedVehicleCategory]}
                    {selectedBooking.accessibilityRequired ? ' · Accessibility required' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectBooking(selectedBooking.id)}
                  className={`${buttonSecondaryClass} py-1.5 px-3 text-xs`}
                >
                  View full booking
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <div>
                  <p className="text-slate-500">Pickup ({formatDateTimeET(selectedBooking.pickupAtUtc)})</p>
                  <p className="font-medium text-[#0B172A] mt-0.5">{selectedBooking.pickupAddress}</p>
                </div>
                <div>
                  <p className="text-slate-500">Drop-off ({selectedBooking.estimatedDurationMinutes}m est. + {store.settings.dispatchBufferMinutes}m buffer)</p>
                  <p className="font-medium text-[#0B172A] mt-0.5">{selectedBooking.dropoffAddress}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Step 1: Select Driver */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#0B172A]">
                    1. Select eligible driver
                  </h3>
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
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
                          className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/70'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0B172A] truncate">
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
                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                    {store.vehicles.map((v) => {
                      const selected = v.id === selectedVehicleId;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVehicleId(v.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/70'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0B172A] truncate">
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

              {/* Conflict & Eligibility Check Result */}
              {eligibility && (
                <div
                  className={`p-3.5 rounded-md border text-xs ${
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

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={!selectedDriverId || !selectedVehicleId || (eligibility !== null && !eligibility.eligible)}
                  onClick={handleConfirm}
                  className={buttonPrimaryClass}
                >
                  Confirm manual assignment
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Active & Assigned Trips Monitoring */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              Active Trips ({activeTrips.length})
            </h2>
          </div>
          {activeTrips.length === 0 ? (
            <p className="px-5 py-6 text-xs text-slate-500">No trips currently en route.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeTrips.map((b) => (
                <div key={b.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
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

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0B172A]">
              Upcoming Assigned Trips ({assigned.length})
            </h2>
          </div>
          {assigned.length === 0 ? (
            <p className="px-5 py-6 text-xs text-slate-500">No upcoming assigned trips.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {assigned.map((b) => (
                <div key={b.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0B172A] truncate">
                      <span className="font-mono text-[#2563EB]">{b.reference}</span> · {b.passengerName}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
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
                    }}
                    className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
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
