import { useState } from 'react';
import { Check, Clock, Phone, Wallet } from 'lucide-react';
import type {
  BookingStatus,
  DemoUserSession,
  Driver,
  LibertyRideStore,
} from '../../types/domain';
import {
  formatDateTimeET,
  getVehicleLabel,
} from '../../lib/validation/rules';
import {
  BookingStatusBadge,
  DriverStatusBadge,
  Field,
  Modal,
  PageHeader,
  buttonDangerClass,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';
import { MapPreviewCard } from '../ui/MapPreviewCard';

const TRIP_STEPS = [
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'driver_en_route', label: 'En Route' },
  { key: 'arrived_at_pickup', label: 'Arrived' },
  { key: 'passenger_onboard', label: 'Onboard' },
  { key: 'completed', label: 'Done' },
] as const;

function getStepIndex(status: BookingStatus, isAccepted: boolean): number {
  if (status === 'completed') return 5;
  if (status === 'passenger_onboard') return 4;
  if (status === 'arrived_at_pickup') return 3;
  if (status === 'driver_en_route') return 2;
  if (status === 'assigned' && isAccepted) return 1;
  return 0;
}

export function DriverPortal({
  activeView,
  session,
  store,
  onAccept,
  onDecline,
  onTransitionStatus,
  onUpdateAvailability,
  onReportIssue,
}: {
  activeView: string;
  session: DemoUserSession;
  store: LibertyRideStore;
  onAccept: (bookingId: string) => void;
  onDecline: (bookingId: string, reason: string) => void;
  onTransitionStatus: (
    bookingId: string,
    nextStatus: BookingStatus,
    note: string
  ) => { ok: boolean; error?: string };
  onUpdateAvailability: (driver: Driver) => void;
  onReportIssue: (bookingId: string, issue: string) => void;
}) {
  const driverId = session.driverId ?? 'drv-1';
  const driver = store.drivers.find((d) => d.id === driverId);
  const myTrips = store.bookings
    .filter((b) => b.assignedDriverId === driverId)
    .sort((a, b) => Date.parse(a.pickupAtUtc) - Date.parse(b.pickupAtUtc));

  const activeOrUpcoming = myTrips.filter(
    (b) => !['completed', 'cancelled', 'no_show'].includes(b.status)
  );
  const history = myTrips.filter((b) =>
    ['completed', 'cancelled', 'no_show'].includes(b.status)
  );
  const nextTrip = activeOrUpcoming[0] ?? null;

  const [declineBookingId, setDeclineBookingId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [issueBookingId, setIssueBookingId] = useState<string | null>(null);
  const [issueText, setIssueText] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const renderTripCard = (b: typeof myTrips[number], prominent = false) => {
    const activeAssignment = store.assignments.find(
      (a) => a.bookingId === b.id && a.driverId === driverId && a.isActive
    );
    const isAccepted = Boolean(activeAssignment?.acceptedAt);
    const stepIdx = getStepIndex(b.status, isAccepted);

    return (
      <article
        key={b.id}
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 ${
          prominent ? 'ring-1 ring-[#2563EB]/25' : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-mono text-xs font-semibold text-[#2563EB]">{b.reference}</p>
            <h3 className="text-base font-semibold text-[#0B172A] mt-0.5">{b.passengerName}</h3>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {formatDateTimeET(b.pickupAtUtc)} · {b.passengerCount} pax
            </p>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        {/* Visual Trip Execution Stepper */}
        <div className="pb-1" aria-label="Trip progress">
          <div className="grid grid-cols-6 gap-0.5">
            {TRIP_STEPS.map((st, idx) => {
              const done = idx < stepIdx || b.status === 'completed';
              const active = idx === stepIdx && b.status !== 'completed';
              return (
                <div key={st.key} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <div className="w-full flex items-center">
                    <div
                      className={`h-1 flex-1 ${
                        idx === 0 ? 'bg-transparent' : idx <= stepIdx ? 'bg-[#2563EB]' : 'bg-slate-200'
                      }`}
                    />
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-mono font-semibold ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : active
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    <div
                      className={`h-1 flex-1 ${
                        idx === TRIP_STEPS.length - 1
                          ? 'bg-transparent'
                          : idx < stepIdx
                            ? 'bg-[#2563EB]'
                            : 'bg-slate-200'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] truncate max-w-full ${
                      active
                        ? 'font-semibold text-[#2563EB]'
                        : done
                          ? 'font-medium text-emerald-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modular Route Preview & Google Maps Navigation Link */}
        <MapPreviewCard
          pickupAddress={b.pickupAddress}
          dropoffAddress={b.dropoffAddress}
          compact
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div className="flex items-center justify-between sm:block">
            <span className="text-slate-500 block">Passenger phone</span>
            <a
              href={`tel:${b.passengerPhone.replace(/[^\d+]/g, '')}`}
              className="inline-flex items-center gap-1.5 font-mono font-medium text-[#2563EB] hover:underline mt-0.5"
            >
              <Phone className="h-3.5 w-3.5" />
              {b.passengerPhone}
            </a>
          </div>
          <div>
            <span className="text-slate-500 block">Assigned vehicle</span>
            <span className="font-medium text-[#0B172A]">
              {getVehicleLabel(store.vehicles, b.assignedVehicleId)}
            </span>
          </div>
          {b.specialInstructions && (
            <div className="sm:col-span-2 pt-2 border-t border-slate-200">
              <span className="text-slate-500 block">Trip instructions</span>
              <span className="text-[#1F2937]">{b.specialInstructions}</span>
            </div>
          )}
        </div>

        {/* Large Mobile-First Trip Progression Buttons */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 pt-1">
          {b.status === 'assigned' && !isAccepted && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAccept(b.id);
                  setActionMsg(`Accepted assignment ${b.reference}.`);
                }}
                className={`${buttonPrimaryClass} flex-1 sm:flex-none`}
              >
                Accept assignment
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeclineBookingId(b.id);
                  setDeclineReason('');
                }}
                className={buttonDangerClass}
              >
                Decline
              </button>
            </>
          )}
          {b.status === 'assigned' && isAccepted && (
            <button
              type="button"
              onClick={() => {
                const res = onTransitionStatus(b.id, 'driver_en_route', 'Driver marked En Route to pickup.');
                if (res.ok) setActionMsg(`${b.reference} marked Driver En Route.`);
              }}
              className={`${buttonPrimaryClass} flex-1 sm:flex-none`}
            >
              Mark En Route
            </button>
          )}
          {b.status === 'driver_en_route' && (
            <button
              type="button"
              onClick={() => {
                const res = onTransitionStatus(b.id, 'arrived_at_pickup', 'Driver arrived at pickup location.');
                if (res.ok) setActionMsg(`${b.reference} marked Arrived at Pickup.`);
              }}
              className={`${buttonPrimaryClass} flex-1 sm:flex-none`}
            >
              Arrived at Pickup
            </button>
          )}
          {b.status === 'arrived_at_pickup' && (
            <button
              type="button"
              onClick={() => {
                const res = onTransitionStatus(b.id, 'passenger_onboard', 'Passenger onboard.');
                if (res.ok) setActionMsg(`${b.reference} marked Passenger Onboard.`);
              }}
              className={`${buttonPrimaryClass} flex-1 sm:flex-none`}
            >
              Passenger Onboard
            </button>
          )}
          {b.status === 'passenger_onboard' && (
            <button
              type="button"
              onClick={() => {
                const res = onTransitionStatus(b.id, 'completed', 'Trip completed safely.');
                if (res.ok) setActionMsg(`${b.reference} marked Completed.`);
              }}
              className={`${buttonPrimaryClass} flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-800`}
            >
              Complete Trip
            </button>
          )}
          {!['completed', 'cancelled', 'no_show'].includes(b.status) && (
            <button
              type="button"
              onClick={() => {
                setIssueBookingId(b.id);
                setIssueText(b.driverIssueReport ?? '');
              }}
              className={buttonSecondaryClass}
            >
              Report issue
            </button>
          )}
        </div>
      </article>
    );
  };

  if (activeView === 'earnings') {
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader
          title="Earnings & Payouts"
          description="Transparent driver payout tracking and settlement statements."
        />
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0B172A] text-[#C5A15A]">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                <Clock className="h-3.5 w-3.5" />
                Coming Soon · Phase 4
              </p>
              <h2 className="mt-1 text-base font-semibold text-[#0B172A]">
                Driver payouts are not yet live in this workspace
              </h2>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                Automated trip settlements, weekly statements, and Stripe Connect disbursements are planned for Phase 4. No payout amounts are fabricated here.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-slate-600">Completed trips on file</span>
            <span className="font-mono font-semibold tabular-nums text-[#0B172A]">
              {driver?.completedTripsCount ?? history.length}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (activeView === 'availability' && driver) {
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader title="Availability" description="Set your current shift status for dispatchers." />
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#0B172A]">Current Status</p>
              <p className="text-xs text-slate-500 mt-0.5">{driver.availabilityNotes}</p>
            </div>
            <DriverStatusBadge status={driver.status} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                onUpdateAvailability({
                  ...driver,
                  status: 'active',
                  isAvailable: true,
                  updatedAt: new Date().toISOString(),
                })
              }
              className={buttonPrimaryClass}
            >
              Available for dispatch
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateAvailability({
                  ...driver,
                  status: 'offline',
                  isAvailable: false,
                  updatedAt: new Date().toISOString(),
                })
              }
              className={buttonSecondaryClass}
            >
              Go offline
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (activeView === 'profile' && driver) {
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader title="Driver Profile" description="Your active Liberty Ride driver record." />
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Full Name</dt>
              <dd className="font-semibold text-[#0B172A]">{driver.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Driver ID</dt>
              <dd className="font-mono text-[#0B172A]">{driver.driverCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="text-slate-700">{driver.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Service Area</dt>
              <dd className="text-slate-700">{driver.serviceArea}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Completed Trips</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#0B172A]">{driver.completedTripsCount}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Compliance</dt>
              <dd className="capitalize text-emerald-700 font-medium">
                License {driver.licenseVerification} · Background {driver.backgroundCheck}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    );
  }

  if (activeView === 'history') {
    return (
      <div className="space-y-5 max-w-3xl">
        <PageHeader title="Trip History" description="Previously completed trips assigned to you." />
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No completed trips yet.</p>
        ) : (
          <div className="space-y-4">{history.map((b) => renderTripCard(b))}</div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title={activeView === 'overview' ? 'My Dashboard' : activeView === 'upcoming' ? 'Upcoming Trips' : 'My Trips'}
        description={`Signed in as ${driver?.fullName ?? session.fullName} · Assigned trips only.`}
        actions={driver ? <DriverStatusBadge status={driver.status} /> : undefined}
      />

      {actionMsg && (
        <div role="status" className="px-4 py-3 text-xs font-medium bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
          {actionMsg}
        </div>
      )}

      {activeOrUpcoming.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm font-semibold text-[#0B172A]">No active assigned trips</p>
          <p className="mt-1 text-xs text-slate-500">
            New manual dispatch assignments from Liberty Ride operations will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeView === 'overview' && nextTrip && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-500">Next Assigned Trip</h2>
              {renderTripCard(nextTrip, true)}
            </div>
          )}
          {activeView !== 'overview' && activeOrUpcoming.map((b) => renderTripCard(b))}
          {activeView === 'overview' && activeOrUpcoming.length > 1 && (
            <div className="space-y-2 pt-2">
              <h2 className="text-xs font-semibold text-slate-500">Additional Assigned Trips</h2>
              {activeOrUpcoming.slice(1).map((b) => renderTripCard(b))}
            </div>
          )}
        </div>
      )}

      <Modal open={Boolean(declineBookingId)} title="Decline assignment" onClose={() => setDeclineBookingId(null)}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!declineBookingId || !declineReason.trim()) return;
            onDecline(declineBookingId, declineReason.trim());
            setDeclineBookingId(null);
            setActionMsg('Assignment declined and returned to the dispatch queue.');
          }}
        >
          <Field label="Reason for declining" required>
            <textarea rows={3} required value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} placeholder="e.g. Shift conflict or vehicle inspection needed" className={inputClass} />
          </Field>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={() => setDeclineBookingId(null)} className={buttonSecondaryClass}>Cancel</button>
            <button type="submit" className={buttonDangerClass}>Decline &amp; return to dispatch</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(issueBookingId)} title="Report trip issue" onClose={() => setIssueBookingId(null)}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!issueBookingId || !issueText.trim()) return;
            onReportIssue(issueBookingId, issueText.trim());
            setIssueBookingId(null);
            setActionMsg('Issue reported to Liberty Ride dispatch.');
          }}
        >
          <Field label="Issue details" required>
            <textarea rows={3} required value={issueText} onChange={(e) => setIssueText(e.target.value)} placeholder="Describe traffic delay, flight change, or passenger note..." className={inputClass} />
          </Field>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={() => setIssueBookingId(null)} className={buttonSecondaryClass}>Cancel</button>
            <button type="submit" className={buttonPrimaryClass}>Send to dispatch</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
