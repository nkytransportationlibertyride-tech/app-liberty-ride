import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type {
  Booking,
  DemoUserSession,
  Organization,
  PricingRule,
  ServiceType,
  VehicleCategory,
} from '../../types/domain';
import {
  SERVICE_TYPE_LABELS,
  VEHICLE_CATEGORY_CAPACITY,
  VEHICLE_CATEGORY_LABELS,
  estimateBookingPriceCents,
  formatCurrencyCents,
  validateNewBookingInput,
} from '../../lib/validation/rules';
import {
  Field,
  PageHeader,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';

export function BookingForm({
  session,
  organizations,
  pricingRules,
  onCancel,
  onSubmitBooking,
}: {
  session: DemoUserSession;
  organizations: Organization[];
  pricingRules: PricingRule[];
  onCancel: () => void;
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
  const isOps = session.portal === 'ops';
  const eligibleOrgs = useMemo(
    () =>
      isOps
        ? organizations.filter((o) => o.type !== 'internal' && o.type !== 'fleet_partner')
        : organizations.filter((o) => o.id === session.organizationId),
    [isOps, organizations, session.organizationId]
  );

  const defaultOrg = eligibleOrgs[0];
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

  const [organizationId, setOrganizationId] = useState(defaultOrg?.id ?? '');
  const [requestedByName, setRequestedByName] = useState(session.fullName);
  const [requestedByEmail, setRequestedByEmail] = useState(session.email);
  const [requestedByPhone, setRequestedByPhone] = useState(defaultOrg?.phone ?? '');

  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [passengerCount, setPassengerCount] = useState(1);

  const [serviceType, setServiceType] = useState<ServiceType>('airport_transfer');
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [stops, setStops] = useState<string[]>([]);
  const [pickupDate, setPickupDate] = useState(tomorrow);
  const [pickupTime, setPickupTime] = useState('14:00');
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(60);
  const [flightNumber, setFlightNumber] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');

  const [requestedVehicleCategory, setRequestedVehicleCategory] =
    useState<VehicleCategory>('sedan');
  const [accessibilityRequired, setAccessibilityRequired] = useState(false);

  const [quotedDollars, setQuotedDollars] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  const cleanStops = stops.map((s) => s.trim()).filter(Boolean);
  const estimatedCents = estimateBookingPriceCents({
    serviceType,
    vehicleCategory: requestedVehicleCategory,
    stopsCount: cleanStops.length,
    estimatedDurationMinutes,
    pricingRules,
  });

  const handleOrgChange = (orgId: string) => {
    setOrganizationId(orgId);
    const org = eligibleOrgs.find((o) => o.id === orgId);
    if (org && isOps) {
      setRequestedByName(org.contactPerson);
      setRequestedByEmail(org.email);
      setRequestedByPhone(org.phone);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNewBookingInput({
      organizationId,
      requestedByName,
      requestedByEmail,
      requestedByPhone,
      passengerName,
      passengerPhone,
      passengerEmail,
      serviceType,
      pickupAddress,
      dropoffAddress,
      pickupDate,
      pickupTime,
      passengerCount,
      requestedVehicleCategory,
      flightNumber,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});

    // Convert ET local date/time selection cleanly to ISO UTC (-05:00 winter demo offset)
    const pickupAtUtc = new Date(`${pickupDate}T${pickupTime}:00-05:00`).toISOString();
    const parsedQuoted =
      isOps && quotedDollars.trim() !== ''
        ? Math.round(Number(quotedDollars) * 100)
        : null;

    const booking = onSubmitBooking({
      organizationId,
      requestedByName: requestedByName.trim(),
      requestedByEmail: requestedByEmail.trim(),
      requestedByPhone: requestedByPhone.trim(),
      passengerName: passengerName.trim(),
      passengerPhone: passengerPhone.trim(),
      passengerEmail: passengerEmail.trim(),
      serviceType,
      pickupAddress: pickupAddress.trim(),
      dropoffAddress: dropoffAddress.trim(),
      stops: cleanStops,
      pickupAtUtc,
      estimatedDurationMinutes,
      passengerCount,
      requestedVehicleCategory,
      accessibilityRequired,
      flightNumber: flightNumber.trim(),
      specialInstructions: specialInstructions.trim(),
      internalNotes: isOps ? internalNotes.trim() : '',
      quotedPriceCents: parsedQuoted !== null && Number.isFinite(parsedQuoted) ? parsedQuoted : null,
    });

    setCreatedBooking(booking);
  };

  if (createdBooking) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-lg p-8 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xl font-semibold text-[#0B172A]">
              {isOps ? 'Booking created' : 'Transportation request submitted'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Reference{' '}
              <span className="font-mono font-semibold text-[#0B172A]">
                {createdBooking.reference}
              </span>{' '}
              has been saved with status{' '}
              <span className="font-medium capitalize">
                {createdBooking.status.replaceAll('_', ' ')}
              </span>
              .
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Passenger</dt>
            <dd className="font-medium text-[#0B172A]">{createdBooking.passengerName}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Service</dt>
            <dd className="font-medium text-[#0B172A]">
              {SERVICE_TYPE_LABELS[createdBooking.serviceType]}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Pickup</dt>
            <dd className="text-[#1F2937]">{createdBooking.pickupAddress}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Drop-off</dt>
            <dd className="text-[#1F2937]">{createdBooking.dropoffAddress}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Estimated Price</dt>
            <dd className="font-mono tabular-nums font-medium text-[#0B172A]">
              {formatCurrencyCents(createdBooking.estimatedPriceCents)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Quoted Price</dt>
            <dd className="font-mono tabular-nums font-medium text-[#0B172A]">
              {formatCurrencyCents(createdBooking.quotedPriceCents)}
            </dd>
          </div>
        </dl>

        <div className="pt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCancel}
            className={buttonPrimaryClass}
          >
            Back to bookings
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedBooking(null);
              setPassengerName('');
              setPassengerPhone('');
              setPassengerEmail('');
              setPickupAddress('');
              setDropoffAddress('');
              setStops([]);
              setFlightNumber('');
              setSpecialInstructions('');
              setQuotedDollars('');
            }}
            className={buttonSecondaryClass}
          >
            Create another booking
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isOps ? 'Create New Booking' : 'New Transportation Request'}
        description={
          isOps
            ? 'Enter business client trip details, vehicle requirements, and optional confirmed quote.'
            : 'Submit a non-medical guest or corporate trip request. Liberty Ride operations will confirm pricing and dispatch.'
        }
        actions={
          <button type="button" onClick={onCancel} className={buttonSecondaryClass}>
            Cancel
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6" noValidate>
        <div className="lg:col-span-8 space-y-6">
          {/* Section 1: Business Customer */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0B172A]">01. Business customer</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Organization" required error={errors.organizationId}>
                <select
                  value={organizationId}
                  onChange={(e) => handleOrgChange(e.target.value)}
                  disabled={!isOps}
                  className={`${inputClass} disabled:bg-slate-50`}
                >
                  {eligibleOrgs.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Booking contact name" required error={errors.requestedByName}>
                <input
                  type="text"
                  value={requestedByName}
                  onChange={(e) => setRequestedByName(e.target.value)}
                  placeholder="Front desk or coordinator name"
                  className={inputClass}
                />
              </Field>
              <Field label="Contact email" error={errors.requestedByEmail}>
                <input
                  type="email"
                  value={requestedByEmail}
                  onChange={(e) => setRequestedByEmail(e.target.value)}
                  placeholder="contact@organization.com"
                  className={inputClass}
                />
              </Field>
              <Field label="Contact phone">
                <input
                  type="tel"
                  value={requestedByPhone}
                  onChange={(e) => setRequestedByPhone(e.target.value)}
                  placeholder="(859) 555-0100"
                  className={inputClass}
                />
              </Field>
            </div>
          </section>

          {/* Section 2: Passenger Information */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0B172A]">02. Passenger information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Passenger name" required error={errors.passengerName}>
                <input
                  type="text"
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="Full name (no guest account required)"
                  className={inputClass}
                />
              </Field>
              <Field label="Passenger phone" required error={errors.passengerPhone}>
                <input
                  type="tel"
                  value={passengerPhone}
                  onChange={(e) => setPassengerPhone(e.target.value)}
                  placeholder="(513) 555-0144"
                  className={inputClass}
                />
              </Field>
              <Field label="Passenger email (optional)" error={errors.passengerEmail}>
                <input
                  type="email"
                  value={passengerEmail}
                  onChange={(e) => setPassengerEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className={inputClass}
                />
              </Field>
              <Field label="Number of passengers" required error={errors.passengerCount}>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={passengerCount}
                  onChange={(e) => setPassengerCount(Number(e.target.value))}
                  className={`${inputClass} tabular-nums font-mono`}
                />
              </Field>
            </div>
          </section>

          {/* Section 3: Trip Details */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0B172A]">03. Trip details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Service type" required>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                  className={inputClass}
                >
                  {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((key) => (
                    <option key={key} value={key}>
                      {SERVICE_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Flight number (when applicable)">
                <input
                  type="text"
                  value={flightNumber}
                  onChange={(e) => setFlightNumber(e.target.value)}
                  placeholder="e.g. DL 1422"
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Pickup address" required error={errors.pickupAddress}>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="CVG Airport Terminal 3, or street address"
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Drop-off address" required error={errors.dropoffAddress}>
                  <input
                    type="text"
                    value={dropoffAddress}
                    onChange={(e) => setDropoffAddress(e.target.value)}
                    placeholder="10 W Rivercenter Blvd, Covington, KY 41011"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">Intermediate stops</span>
                  <button
                    type="button"
                    onClick={() => setStops((prev) => [...prev, ''])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add stop
                  </button>
                </div>
                {stops.map((stop, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={stop}
                      onChange={(e) =>
                        setStops((prev) => prev.map((s, i) => (i === idx ? e.target.value : s)))
                      }
                      placeholder={`Stop ${idx + 1} address`}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove stop ${idx + 1}`}
                      className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <Field label="Pickup date (America/New_York)" required error={errors.pickupDate}>
                <input
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Pickup time (ET)" required error={errors.pickupTime}>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Estimated duration (minutes)">
                <input
                  type="number"
                  min={20}
                  max={600}
                  step={15}
                  value={estimatedDurationMinutes}
                  onChange={(e) => setEstimatedDurationMinutes(Number(e.target.value))}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Special instructions">
                  <textarea
                    rows={3}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Luggage notes, meet-and-greet signage, resident walker stowage..."
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          </section>

          {/* Section 4: Vehicle Requirements */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#0B172A]">04. Vehicle requirements</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(Object.keys(VEHICLE_CATEGORY_LABELS) as VehicleCategory[]).map((cat) => {
                const selected = requestedVehicleCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRequestedVehicleCategory(cat)}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#2563EB] bg-blue-50/70 text-[#0B172A]'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <p className="text-sm font-semibold">{VEHICLE_CATEGORY_LABELS[cat]}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      Up to {VEHICLE_CATEGORY_CAPACITY[cat]} pax
                    </p>
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={accessibilityRequired}
                onChange={(e) => setAccessibilityRequired(e.target.checked)}
                className="rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>Accessibility assistance required (low-floor entry or walker stowage)</span>
            </label>
          </section>
        </div>

        {/* Section 5: Pricing and Review */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold text-[#0B172A]">05. Pricing and review</h2>

            <dl className="space-y-2.5 text-xs border-b border-slate-200 pb-4">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Organization</dt>
                <dd className="font-medium text-[#0B172A] text-right truncate">
                  {eligibleOrgs.find((o) => o.id === organizationId)?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Service</dt>
                <dd className="font-medium text-[#0B172A] text-right">
                  {SERVICE_TYPE_LABELS[serviceType]}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Vehicle</dt>
                <dd className="font-medium text-[#0B172A]">
                  {VEHICLE_CATEGORY_LABELS[requestedVehicleCategory]} · {passengerCount} pax
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Additional stops</dt>
                <dd className="font-mono tabular-nums text-[#0B172A]">{cleanStops.length}</dd>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
                <dt className="text-slate-700 font-medium">Estimated fare (USD)</dt>
                <dd className="font-mono tabular-nums text-sm font-semibold text-[#0B172A]">
                  {formatCurrencyCents(estimatedCents)}
                </dd>
              </div>
            </dl>

            {isOps ? (
              <div className="space-y-3">
                <Field
                  label="Final quoted price (USD)"
                  hint="Leave blank to save as Requested pending quote."
                >
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={quotedDollars}
                    onChange={(e) => setQuotedDollars(e.target.value)}
                    placeholder={(estimatedCents / 100).toFixed(2)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </Field>
                <Field label="Internal dispatch notes (staff only)">
                  <textarea
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Never shown to business clients"
                    className={inputClass}
                  />
                </Field>
              </div>
            ) : (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3">
                Business requests are submitted as <strong>Requested</strong>. Liberty Ride operations will confirm the final quote and assign an approved driver and vehicle.
              </p>
            )}

            {Object.keys(errors).length > 0 && (
              <p className="text-xs text-red-600 font-medium">
                Please fix the highlighted required fields before submitting.
              </p>
            )}

            <button type="submit" className={`${buttonPrimaryClass} w-full`}>
              {isOps ? 'Save booking' : 'Submit request'}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
