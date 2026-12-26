import React, { useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import type {
  Booking,
  BookingStatus,
  BookingStatusHistoryEntry,
  DemoUserSession,
  Driver,
  Organization,
  Vehicle,
} from '../../types/domain';
import {
  SERVICE_TYPE_LABELS,
  VEHICLE_CATEGORY_LABELS,
  buildMapsNavigationUrl,
  formatCurrencyCents,
  formatDateTimeET,
  getDriverName,
  getOrgName,
  getVehicleLabel,
} from '../../lib/validation/rules';
import {
  canDispatchTrips,
  canViewInternalNotes,
} from '../../lib/permissions/rbac';
import {
  BookingStatusBadge,
  Field,
  Modal,
  buttonDangerClass,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';

export function BookingDetailModal({
  booking,
  session,
  organizations,
  drivers,
  vehicles,
  history,
  onClose,
  onTransitionStatus,
  onOpenDispatch,
}: {
  booking: Booking | null;
  session: DemoUserSession;
  organizations: Organization[];
  drivers: Driver[];
  vehicles: Vehicle[];
  history: BookingStatusHistoryEntry[];
  onClose: () => void;
  onTransitionStatus: (
    bookingId: string,
    nextStatus: BookingStatus,
    note: string,
    options?: { cancellationReason?: string; quotedPriceCents?: number | null }
  ) => { ok: boolean; error?: string };
  onOpenDispatch?: (bookingId: string) => void;
}) {
  const [quoteInput, setQuoteInput] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!booking) return null;

  const isOps = canDispatchTrips(session.activeRole);
  const showInternal = canViewInternalNotes(session.activeRole);
  const bookingHistory = history
    .filter((h) => h.bookingId === booking.id)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  const assignedDriver = drivers.find((d) => d.id === booking.assignedDriverId);
  const assignedVehicle = vehicles.find((v) => v.id === booking.assignedVehicleId);

  const handleAction = (
    nextStatus: BookingStatus,
    note: string,
    options?: { cancellationReason?: string; quotedPriceCents?: number | null }
  ) => {
    setErrorMsg(null);
    const res = onTransitionStatus(booking.id, nextStatus, note, options);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Action could not be completed.');
    } else if (nextStatus === 'cancelled') {
      setShowCancel(false);
      setCancelReason('');
    }
  };

  return (
    <Modal
      open={Boolean(booking)}
      title={`${booking.reference} · ${booking.passengerName}`}
      subtitle={`${getOrgName(organizations, booking.organizationId)} · ${SERVICE_TYPE_LABELS[booking.serviceType]}`}
      onClose={onClose}
      size="xl"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            <BookingStatusBadge status={booking.status} />
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Pickup: {formatDateTimeET(booking.pickupAtUtc)}
            </span>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-500">
              {booking.quotedPriceCents !== null ? 'Quoted Price' : 'Estimated Price'}
            </p>
            <p className="text-base font-semibold font-mono tabular-nums text-[#0B172A]">
              {formatCurrencyCents(booking.quotedPriceCents ?? booking.estimatedPriceCents)}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="px-3.5 py-2.5 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Route & Trip */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-500">Trip Details</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-slate-500">Pickup</p>
                  <p className="font-medium text-[#0B172A]">{booking.pickupAddress}</p>
                  <a
                    href={buildMapsNavigationUrl(booking.pickupAddress)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline mt-0.5"
                  >
                    Open in Maps <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              {booking.stops.map((stop, idx) => (
                <div key={idx} className="pl-6 text-xs text-slate-600">
                  Stop {idx + 1}: {stop}
                </div>
              ))}
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C5A15A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] text-slate-500">Drop-off</p>
                  <p className="font-medium text-[#0B172A]">{booking.dropoffAddress}</p>
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <dt className="text-slate-500">Vehicle Category</dt>
                <dd className="font-medium text-[#0B172A]">
                  {VEHICLE_CATEGORY_LABELS[booking.requestedVehicleCategory]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Passengers</dt>
                <dd className="font-mono tabular-nums font-medium text-[#0B172A]">
                  {booking.passengerCount}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Flight Number</dt>
                <dd className="font-mono font-medium text-[#0B172A]">
                  {booking.flightNumber || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Accessibility</dt>
                <dd className="font-medium text-[#0B172A]">
                  {booking.accessibilityRequired ? 'Required' : 'Standard'}
                </dd>
              </div>
            </dl>

            {booking.specialInstructions && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700">
                <p className="font-semibold text-[#0B172A] mb-1">Special instructions</p>
                {booking.specialInstructions}
              </div>
            )}

            {showInternal && booking.internalNotes && (
              <div className="p-3 bg-[#F7F1E3]/60 border border-[#E4D3AE] rounded-md text-xs text-[#5B4514]">
                <p className="font-semibold mb-1">Internal dispatch note (hidden from clients)</p>
                {booking.internalNotes}
              </div>
            )}
          </div>

          {/* Passenger & Assignment */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-500">Contacts &amp; Assignment</h3>
            <dl className="grid grid-cols-1 gap-3 text-xs border-b border-slate-100 pb-4">
              <div>
                <dt className="text-slate-500">Passenger</dt>
                <dd className="font-medium text-[#0B172A] text-sm">{booking.passengerName}</dd>
                <dd className="text-slate-600">
                  {booking.passengerPhone}
                  {booking.passengerEmail ? ` · ${booking.passengerEmail}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Requested by</dt>
                <dd className="font-medium text-[#0B172A]">{booking.requestedByName}</dd>
                <dd className="text-slate-600">
                  {booking.requestedByPhone} · {booking.requestedByEmail}
                </dd>
              </div>
            </dl>

            <dl className="grid grid-cols-1 gap-3 text-xs">
              <div>
                <dt className="text-slate-500">Assigned Driver</dt>
                <dd className="font-medium text-[#0B172A]">
                  {getDriverName(drivers, booking.assignedDriverId)}
                </dd>
                {assignedDriver && session.portal === 'ops' && (
                  <dd className="text-slate-500">
                    {assignedDriver.phone} · License {assignedDriver.licenseVerification}
                  </dd>
                )}
              </div>
              <div>
                <dt className="text-slate-500">Assigned Vehicle</dt>
                <dd className="font-medium text-[#0B172A]">
                  {assignedVehicle ? getVehicleLabel(vehicles, assignedVehicle.id) : 'Unassigned'}
                </dd>
              </div>
            </dl>

            {booking.cancellationReason && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
                <p className="font-semibold mb-0.5">Cancellation reason</p>
                {booking.cancellationReason}
              </div>
            )}

            {/* Ops controls */}
            {isOps && !['completed', 'cancelled', 'no_show'].includes(booking.status) && (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[140px]">
                    <Field label="Set quote (USD)">
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={quoteInput}
                        onChange={(e) => setQuoteInput(e.target.value)}
                        placeholder={((booking.quotedPriceCents ?? booking.estimatedPriceCents) / 100).toFixed(2)}
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const cents = quoteInput.trim()
                        ? Math.round(Number(quoteInput) * 100)
                        : booking.quotedPriceCents ?? booking.estimatedPriceCents;
                      handleAction(
                        booking.status === 'requested' ? 'confirmed' : 'quoted',
                        `Quote confirmed at ${formatCurrencyCents(cents)}.`,
                        { quotedPriceCents: cents }
                      );
                    }}
                    className={buttonSecondaryClass}
                  >
                    {booking.status === 'requested' ? 'Quote & confirm' : 'Update quote'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {onOpenDispatch && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenDispatch(booking.id);
                      }}
                      className={buttonPrimaryClass}
                    >
                      {booking.assignedDriverId ? 'Reassign driver' : 'Assign driver & vehicle'}
                    </button>
                  )}
                  {booking.status === 'requested' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleAction('confirmed', 'Booking confirmed by operations.')
                      }
                      className={buttonSecondaryClass}
                    >
                      Confirm booking
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Cancellation workflow for authorized Ops or Business Admins/Bookers */}
            {!['completed', 'cancelled', 'no_show'].includes(booking.status) &&
              session.activeRole !== 'business_viewer' &&
              session.portal !== 'driver' &&
              session.portal !== 'fleet' && (
                <div className="pt-2">
                  {!showCancel ? (
                    <button
                      type="button"
                      onClick={() => setShowCancel(true)}
                      className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      Cancel this booking
                    </button>
                  ) : (
                    <div className="p-3 bg-red-50/60 border border-red-200 rounded-md space-y-2.5">
                      <Field label="Cancellation reason" required>
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="e.g. Guest flight cancelled"
                          className={inputClass}
                        />
                      </Field>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!cancelReason.trim()) {
                              setErrorMsg('Provide a reason before cancelling.');
                              return;
                            }
                            handleAction('cancelled', `Cancelled: ${cancelReason.trim()}`, {
                              cancellationReason: cancelReason.trim(),
                            });
                          }}
                          className={buttonDangerClass}
                        >
                          Confirm cancellation
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCancel(false)}
                          className={buttonSecondaryClass}
                        >
                          Keep booking
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>
        </div>

        {/* Status Audit Timeline */}
        <div className="pt-4 border-t border-slate-200">
          <h3 className="text-xs font-semibold text-slate-500 mb-3">
            Activity Timeline (America/New_York)
          </h3>
          {bookingHistory.length === 0 ? (
            <p className="text-xs text-slate-500">No recorded status transitions yet.</p>
          ) : (
            <ol className="space-y-3">
              {bookingHistory.map((entry) => (
                <li key={entry.id} className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 text-xs pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div>
                    <p className="font-medium text-[#0B172A]">
                      {entry.fromStatus ? `${entry.fromStatus.replaceAll('_', ' ')} → ` : ''}
                      {entry.toStatus.replaceAll('_', ' ')}
                    </p>
                    <p className="text-slate-600 mt-0.5">{entry.note}</p>
                    <p className="text-slate-400 mt-0.5">
                      {entry.changedBy} · {entry.changedByRole}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                    {formatDateTimeET(entry.timestamp)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </Modal>
  );
}
