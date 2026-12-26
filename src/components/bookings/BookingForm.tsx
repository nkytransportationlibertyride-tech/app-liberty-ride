import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Minus,
  Plane,
  Plus,
  Trash2,
} from 'lucide-react';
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
import { MapPreviewCard } from '../ui/MapPreviewCard';

const DRAFT_KEY = 'liberty_ride_booking_draft_v1';

const WIZARD_STEPS = [
  { id: 1, short: 'Service', title: 'Service & Client' },
  { id: 2, short: 'Trip', title: 'Route & Schedule' },
  { id: 3, short: 'Guest', title: 'Passenger Details' },
  { id: 4, short: 'Vehicle', title: 'Vehicle & Access' },
  { id: 5, short: 'Review', title: 'Estimate & Review' },
] as const;

type WizardDraft = {
  step: number;
  organizationId: string;
  requestedByName: string;
  requestedByEmail: string;
  requestedByPhone: string;
  serviceType: ServiceType;
  pickupAddress: string;
  dropoffAddress: string;
  stops: string[];
  pickupDate: string;
  pickupTime: string;
  estimatedDurationMinutes: number;
  flightNumber: string;
  specialInstructions: string;
  passengerName: string;
  passengerPhone: string;
  passengerEmail: string;
  passengerCount: number;
  requestedVehicleCategory: VehicleCategory;
  accessibilityRequired: boolean;
  quotedDollars: string;
  internalNotes: string;
};

function readDraft(): Partial<WizardDraft> | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<WizardDraft>;
  } catch {
    return null;
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore storage errors
  }
}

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
  const tomorrow = useMemo(() => {
    const d = new Date(Date.now() + 86400_000);
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d);
  }, []);

  const initialDraft = useMemo(() => readDraft(), []);
  const draftMatchesRole =
    initialDraft &&
    (!isOps ? initialDraft.organizationId === session.organizationId : true);
  const d = draftMatchesRole ? initialDraft : null;

  const [step, setStep] = useState<number>(d?.step && d.step >= 1 && d.step <= 5 ? d.step : 1);
  const [organizationId, setOrganizationId] = useState(d?.organizationId ?? defaultOrg?.id ?? '');
  const [requestedByName, setRequestedByName] = useState(d?.requestedByName ?? session.fullName);
  const [requestedByEmail, setRequestedByEmail] = useState(d?.requestedByEmail ?? session.email);
  const [requestedByPhone, setRequestedByPhone] = useState(d?.requestedByPhone ?? defaultOrg?.phone ?? '');

  const [serviceType, setServiceType] = useState<ServiceType>(d?.serviceType ?? 'airport_transfer');
  const [pickupAddress, setPickupAddress] = useState(d?.pickupAddress ?? '');
  const [dropoffAddress, setDropoffAddress] = useState(d?.dropoffAddress ?? '');
  const [stops, setStops] = useState<string[]>(Array.isArray(d?.stops) ? d.stops : []);
  const [pickupDate, setPickupDate] = useState(d?.pickupDate ?? tomorrow);
  const [pickupTime, setPickupTime] = useState(d?.pickupTime ?? '14:00');
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(
    d?.estimatedDurationMinutes ?? 60
  );
  const [flightNumber, setFlightNumber] = useState(d?.flightNumber ?? '');
  const [specialInstructions, setSpecialInstructions] = useState(d?.specialInstructions ?? '');

  const [passengerName, setPassengerName] = useState(d?.passengerName ?? '');
  const [passengerPhone, setPassengerPhone] = useState(d?.passengerPhone ?? '');
  const [passengerEmail, setPassengerEmail] = useState(d?.passengerEmail ?? '');
  const [passengerCount, setPassengerCount] = useState(d?.passengerCount ?? 1);

  const [requestedVehicleCategory, setRequestedVehicleCategory] = useState<VehicleCategory>(
    d?.requestedVehicleCategory ?? 'sedan'
  );
  const [accessibilityRequired, setAccessibilityRequired] = useState(
    d?.accessibilityRequired ?? false
  );

  const [quotedDollars, setQuotedDollars] = useState(d?.quotedDollars ?? '');
  const [internalNotes, setInternalNotes] = useState(d?.internalNotes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [restoredDraft, setRestoredDraft] = useState<boolean>(Boolean(d));

  useEffect(() => {
    if (createdBooking) return;
    try {
      const payload: WizardDraft = {
        step,
        organizationId,
        requestedByName,
        requestedByEmail,
        requestedByPhone,
        serviceType,
        pickupAddress,
        dropoffAddress,
        stops,
        pickupDate,
        pickupTime,
        estimatedDurationMinutes,
        flightNumber,
        specialInstructions,
        passengerName,
        passengerPhone,
        passengerEmail,
        passengerCount,
        requestedVehicleCategory,
        accessibilityRequired,
        quotedDollars,
        internalNotes,
      };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    step,
    organizationId,
    requestedByName,
    requestedByEmail,
    requestedByPhone,
    serviceType,
    pickupAddress,
    dropoffAddress,
    stops,
    pickupDate,
    pickupTime,
    estimatedDurationMinutes,
    flightNumber,
    specialInstructions,
    passengerName,
    passengerPhone,
    passengerEmail,
    passengerCount,
    requestedVehicleCategory,
    accessibilityRequired,
    quotedDollars,
    internalNotes,
    createdBooking,
  ]);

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

  const validateStep = (currentStep: number): Record<string, string> => {
    const stepErrors: Record<string, string> = {};
    if (currentStep === 1) {
      if (!organizationId) stepErrors.organizationId = 'Select an organization.';
      if (!requestedByName.trim()) stepErrors.requestedByName = 'Enter booking contact name.';
      if (requestedByEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestedByEmail.trim())) {
        stepErrors.requestedByEmail = 'Enter a valid email address.';
      }
    }
    if (currentStep === 2) {
      if (!pickupAddress.trim()) stepErrors.pickupAddress = 'Enter a pickup address.';
      if (!dropoffAddress.trim()) stepErrors.dropoffAddress = 'Enter a drop-off address.';
      if (!pickupDate) stepErrors.pickupDate = 'Select a pickup date.';
      if (!pickupTime) stepErrors.pickupTime = 'Select a pickup time.';
    }
    if (currentStep === 3) {
      if (!passengerName.trim()) stepErrors.passengerName = 'Enter passenger name.';
      if (!passengerPhone.trim()) stepErrors.passengerPhone = 'Enter passenger phone number.';
      if (passengerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passengerEmail.trim())) {
        stepErrors.passengerEmail = 'Enter a valid passenger email.';
      }
      if (passengerCount < 1 || passengerCount > 14) {
        stepErrors.passengerCount = 'Passengers must be between 1 and 14.';
      }
    }
    if (currentStep === 4) {
      const cap = VEHICLE_CATEGORY_CAPACITY[requestedVehicleCategory];
      if (passengerCount > cap) {
        stepErrors.requestedVehicleCategory = `${VEHICLE_CATEGORY_LABELS[requestedVehicleCategory]} fits up to ${cap} passengers. Pick a larger category.`;
      }
    }
    return stepErrors;
  };

  const goNext = () => {
    const stepErrs = validateStep(step);
    if (Object.keys(stepErrs).length > 0) {
      setErrors(stepErrs);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
      if (validation.organizationId || validation.requestedByName || validation.requestedByEmail) {
        setStep(1);
      } else if (
        validation.pickupAddress ||
        validation.dropoffAddress ||
        validation.pickupDate ||
        validation.pickupTime
      ) {
        setStep(2);
      } else if (validation.passengerName || validation.passengerPhone || validation.passengerEmail) {
        setStep(3);
      } else if (validation.requestedVehicleCategory || validation.passengerCount) {
        setStep(4);
      }
      return;
    }
    setErrors({});

    const pickupAtUtc = new Date(`${pickupDate}T${pickupTime}:00-05:00`).toISOString();
    const parsedQuoted =
      isOps && quotedDollars.trim() !== '' ? Math.round(Number(quotedDollars) * 100) : null;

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

    clearDraft();
    setCreatedBooking(booking);
  };

  if (createdBooking) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-5">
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
              . Final quote and driver assignment are handled by Liberty Ride operations.
            </p>
          </div>
        </div>

        <MapPreviewCard
          pickupAddress={createdBooking.pickupAddress}
          dropoffAddress={createdBooking.dropoffAddress}
          pickupDatetimeLabel={`${pickupDate} · ${pickupTime} ET`}
          compact
        />

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-sm">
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
            <dt className="text-xs text-slate-500">Estimated Price (not final)</dt>
            <dd className="font-mono tabular-nums font-medium text-[#0B172A]">
              {formatCurrencyCents(createdBooking.estimatedPriceCents)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Confirmed Quote</dt>
            <dd className="font-mono tabular-nums font-medium text-[#0B172A]">
              {createdBooking.quotedPriceCents !== null
                ? formatCurrencyCents(createdBooking.quotedPriceCents)
                : 'Pending review'}
            </dd>
          </div>
        </dl>

        <div className="pt-2 flex flex-col sm:flex-row gap-2">
          <button type="button" onClick={onCancel} className={buttonPrimaryClass}>
            Back to bookings
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedBooking(null);
              setStep(1);
              setPassengerName('');
              setPassengerPhone('');
              setPassengerEmail('');
              setPickupAddress('');
              setDropoffAddress('');
              setStops([]);
              setFlightNumber('');
              setSpecialInstructions('');
              setQuotedDollars('');
              setRestoredDraft(false);
            }}
            className={buttonSecondaryClass}
          >
            Create another booking
          </button>
        </div>
      </div>
    );
  }

  const orgName = eligibleOrgs.find((o) => o.id === organizationId)?.name ?? '—';

  return (
    <div className="space-y-5 pb-20 lg:pb-0">
      <PageHeader
        title={isOps ? 'Create New Booking' : 'New Transportation Request'}
        description={
          isOps
            ? 'Guided 5-step intake for B2B trips, vehicle requirements, and optional confirmed quotes.'
            : 'Submit a guest or corporate trip request. Final quote and dispatch are confirmed by Liberty Ride.'
        }
        actions={
          <button
            type="button"
            onClick={() => {
              clearDraft();
              onCancel();
            }}
            className={buttonSecondaryClass}
          >
            Cancel
          </button>
        }
      />

      {restoredDraft && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-950">
          <span>Resumed your saved draft from this browser session.</span>
          <button
            type="button"
            onClick={() => {
              clearDraft();
              setRestoredDraft(false);
              setStep(1);
              setPickupAddress('');
              setDropoffAddress('');
              setStops([]);
              setPassengerName('');
              setPassengerPhone('');
              setPassengerEmail('');
              setFlightNumber('');
              setSpecialInstructions('');
            }}
            className="font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Discard draft
          </button>
        </div>
      )}

      {/* 5-Step Progress Bar */}
      <nav aria-label="Booking wizard progress" className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4">
        <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
          {WIZARD_STEPS.map((s, idx) => {
            const done = s.id < step;
            const current = s.id === step;
            return (
              <React.Fragment key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id <= step) {
                      setErrors({});
                      setStep(s.id);
                    }
                  }}
                  disabled={s.id > step}
                  className={`flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 sm:px-3 text-left transition-colors shrink-0 ${
                    current
                      ? 'bg-[#0B172A] text-white'
                      : done
                        ? 'text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                        : 'text-slate-400 cursor-default'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                      current
                        ? 'bg-[#2563EB] text-white'
                        : done
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                  </span>
                  <span className="text-xs font-medium whitespace-nowrap">{s.short}</span>
                </button>
                {idx < WIZARD_STEPS.length - 1 && (
                  <div
                    className={`hidden sm:block h-px flex-1 min-w-[12px] ${
                      s.id < step ? 'bg-emerald-300' : 'bg-slate-200'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </nav>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6" noValidate>
        <div className="lg:col-span-8">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                Step {step} of 5
              </p>
              <h2 className="text-lg font-semibold text-[#0B172A] mt-0.5">
                {WIZARD_STEPS[step - 1].title}
              </h2>
            </div>

            {/* STEP 1: SERVICE & ORGANIZATION */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-2">
                    Select service type <span className="text-red-600">*</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((key) => {
                      const active = serviceType === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setServiceType(key)}
                          className={`min-h-[52px] px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            active
                              ? 'border-[#2563EB] bg-blue-50/70 text-[#0B172A]'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="text-sm font-medium">{SERVICE_TYPE_LABELS[key]}</span>
                          {key === 'airport_transfer' && (
                            <Plane className={`h-4 w-4 shrink-0 ${active ? 'text-[#2563EB]' : 'text-slate-400'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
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
                      placeholder="Front desk or coordinator"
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
              </div>
            )}

            {/* STEP 2: ROUTE & SCHEDULE */}
            {step === 2 && (
              <div className="space-y-4">
                <Field label="Pickup address" required error={errors.pickupAddress}>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="CVG Airport Terminal 3, or street address"
                    className={inputClass}
                  />
                </Field>

                <Field label="Drop-off address" required error={errors.dropoffAddress}>
                  <input
                    type="text"
                    value={dropoffAddress}
                    onChange={(e) => setDropoffAddress(e.target.value)}
                    placeholder="10 W Rivercenter Blvd, Covington, KY 41011"
                    className={inputClass}
                  />
                </Field>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700">Intermediate stops (optional)</span>
                    <button
                      type="button"
                      onClick={() => setStops((prev) => [...prev, ''])}
                      className="inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-medium text-[#2563EB] hover:bg-blue-50 rounded-md cursor-pointer"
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
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <Field label="Pickup date (ET)" required error={errors.pickupDate}>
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
                      onChange={(e) => setEstimatedDurationMinutes(Math.max(20, Number(e.target.value) || 60))}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </Field>
                  <Field label="Flight number (optional)">
                    <input
                      type="text"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="e.g. DL 1422"
                      className={`${inputClass} font-mono`}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* STEP 3: PASSENGER */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Passenger full name" required error={errors.passengerName}>
                    <input
                      type="text"
                      value={passengerName}
                      onChange={(e) => setPassengerName(e.target.value)}
                      placeholder="Guest or executive name"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Passenger mobile phone" required error={errors.passengerPhone}>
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
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPassengerCount((c) => Math.max(1, c - 1))}
                        aria-label="Decrease passengers"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="flex h-11 flex-1 items-center justify-center rounded-md border border-slate-200 bg-slate-50 font-mono text-base font-semibold text-[#0B172A] tabular-nums">
                        {passengerCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPassengerCount((c) => Math.min(14, c + 1))}
                        aria-label="Increase passengers"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </Field>
                </div>

                <Field label="Special instructions (optional)">
                  <textarea
                    rows={3}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Luggage count, meet-and-greet signage, walker stowage, lobby entrance..."
                    className={inputClass}
                  />
                </Field>
              </div>
            )}

            {/* STEP 4: VEHICLE */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(VEHICLE_CATEGORY_LABELS) as VehicleCategory[]).map((cat) => {
                    const selected = requestedVehicleCategory === cat;
                    const cap = VEHICLE_CATEGORY_CAPACITY[cat];
                    const tooSmall = passengerCount > cap;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setRequestedVehicleCategory(cat)}
                        className={`min-h-[68px] p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#2563EB] bg-blue-50/70 text-[#0B172A]'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold">{VEHICLE_CATEGORY_LABELS[cat]}</p>
                          <span className={`font-mono text-xs tabular-nums ${tooSmall ? 'text-red-600 font-semibold' : 'text-slate-500'}`}>
                            Max {cap} pax
                          </span>
                        </div>
                        {tooSmall && (
                          <p className="mt-1 text-[11px] text-red-600">
                            Too small for {passengerCount} passengers
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
                {errors.requestedVehicleCategory && (
                  <p className="text-xs font-medium text-red-600">{errors.requestedVehicleCategory}</p>
                )}

                <label className="flex min-h-[48px] items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accessibilityRequired}
                    onChange={(e) => setAccessibilityRequired(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>Accessibility assistance required (low-floor entry or walker stowage)</span>
                </label>
              </div>
            )}

            {/* STEP 5: REVIEW */}
            {step === 5 && (
              <div className="space-y-5">
                {pickupAddress && dropoffAddress && (
                  <MapPreviewCard
                    pickupAddress={pickupAddress}
                    dropoffAddress={dropoffAddress}
                    pickupDatetimeLabel={`${pickupDate} · ${pickupTime} ET`}
                    compact
                  />
                )}

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Organization</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#0B172A]">{orgName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Service</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#0B172A]">
                      {SERVICE_TYPE_LABELS[serviceType]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Passenger</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#0B172A]">
                      {passengerName || '—'} · {passengerCount} pax
                    </dd>
                    <dd className="text-slate-500">{passengerPhone}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Vehicle</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#0B172A]">
                      {VEHICLE_CATEGORY_LABELS[requestedVehicleCategory]}
                      {accessibilityRequired ? ' · Accessible' : ''}
                    </dd>
                  </div>
                  {flightNumber && (
                    <div>
                      <dt className="text-slate-500">Flight</dt>
                      <dd className="mt-0.5 font-mono text-sm font-medium text-[#0B172A]">
                        {flightNumber}
                      </dd>
                    </div>
                  )}
                  {cleanStops.length > 0 && (
                    <div>
                      <dt className="text-slate-500">Intermediate stops</dt>
                      <dd className="mt-0.5 text-sm font-medium text-[#0B172A]">{cleanStops.length}</dd>
                    </div>
                  )}
                </dl>

                {isOps ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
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
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    Business requests are submitted as <strong>Requested</strong>. Liberty Ride operations will confirm the final quote and assign an approved driver and vehicle.
                  </p>
                )}
              </div>
            )}

            {/* Desktop inline actions */}
            <div className="hidden lg:flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={step === 1 ? onCancel : goBack}
                className={buttonSecondaryClass}
              >
                <ArrowLeft className="h-4 w-4" />
                {step === 1 ? 'Cancel' : 'Back'}
              </button>
              {step < 5 ? (
                <button type="button" onClick={goNext} className={buttonPrimaryClass}>
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button type="submit" className={buttonPrimaryClass}>
                  <Check className="h-4 w-4" />
                  <span>{isOps ? 'Save booking' : 'Submit request'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Live Estimate Rail */}
        <aside className="hidden lg:block lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 sticky top-24">
            <h3 className="text-sm font-semibold text-[#0B172A]">Trip Estimate</h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Client</dt>
                <dd className="font-medium text-[#0B172A] text-right truncate">{orgName}</dd>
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
                <dt className="text-slate-500">Duration</dt>
                <dd className="font-mono tabular-nums text-[#0B172A]">{estimatedDurationMinutes} min</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Extra stops</dt>
                <dd className="font-mono tabular-nums text-[#0B172A]">{cleanStops.length}</dd>
              </div>
              <div className="flex justify-between gap-2 pt-3 border-t border-slate-200">
                <dt className="text-slate-700 font-medium">Estimated fare</dt>
                <dd className="font-mono tabular-nums text-base font-semibold text-[#0B172A]">
                  {formatCurrencyCents(estimatedCents)}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Estimate only — final quote is confirmed by Liberty Ride operations.
            </p>
          </div>
        </aside>

        {/* Sticky Mobile Bottom Action Bar above the tab bar */}
        <div className="lg:hidden fixed bottom-[60px] inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md px-3.5 py-2.5 pb-safe">
          <div className="flex items-center justify-between gap-2.5 max-w-lg mx-auto">
            <button
              type="button"
              onClick={step === 1 ? onCancel : goBack}
              className={`${buttonSecondaryClass} px-3.5`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{step === 1 ? 'Cancel' : 'Back'}</span>
            </button>
            <div className="hidden sm:block text-center min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Est. fare</p>
              <p className="font-mono text-xs font-semibold text-[#0B172A] tabular-nums">
                {formatCurrencyCents(estimatedCents)}
              </p>
            </div>
            {step < 5 ? (
              <button type="button" onClick={goNext} className={`${buttonPrimaryClass} flex-1 max-w-[200px]`}>
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="submit" className={`${buttonPrimaryClass} flex-1 max-w-[220px]`}>
                <Check className="h-4 w-4" />
                <span>{isOps ? 'Save booking' : 'Submit request'}</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
