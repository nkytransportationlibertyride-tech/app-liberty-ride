import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, RotateCcw } from 'lucide-react';
import type {
  ActiveUserRole,
  ApplicationStatus,
  CustomerInquiry,
  InquiryStatus,
  LibertyRideStore,
  Organization,
  OrganizationStatus,
  OrganizationType,
  PlatformSettings,
  PricingRule,
  ServiceType,
} from '../../types/domain';
import { getSupabaseConfigStatus } from '../../lib/supabase/client';
import {
  ROLE_LABELS,
  SERVICE_TYPE_LABELS,
  VEHICLE_CATEGORY_LABELS,
  formatCurrencyCents,
  formatDateTimeET,
  getDateKeyInTimezone,
  getOrgName,
} from '../../lib/validation/rules';
import {
  ApplicationStatusBadge,
  Field,
  InquiryStatusBadge,
  MetricCard,
  Modal,
  OrgStatusBadge,
  PageHeader,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';
import { PWAInstallButton } from '../ui/PWAInstallButton';

/* ============================================================
   Organizations / Business Clients / Fleet Partners
   ============================================================ */
export function OrganizationsModule({
  store,
  mode,
  onSaveOrg,
}: {
  store: LibertyRideStore;
  mode: 'clients' | 'partners';
  onSaveOrg: (org: Organization) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<OrganizationType>(mode === 'partners' ? 'fleet_partner' : 'hotel');
  const [status, setStatus] = useState<OrganizationStatus>('active');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const list = store.organizations.filter((o) =>
    mode === 'partners'
      ? o.type === 'fleet_partner'
      : o.type !== 'internal' && o.type !== 'fleet_partner'
  );

  const openNew = () => {
    setEditing(null);
    setName('');
    setType(mode === 'partners' ? 'fleet_partner' : 'hotel');
    setStatus('active');
    setContactPerson('');
    setEmail('');
    setPhone('');
    setBillingAddress('');
    setWebsite('');
    setInternalNotes('');
    setModalOpen(true);
  };

  const openEdit = (o: Organization) => {
    setEditing(o);
    setName(o.name);
    setType(o.type);
    setStatus(o.status);
    setContactPerson(o.contactPerson);
    setEmail(o.email);
    setPhone(o.phone);
    setBillingAddress(o.billingAddress);
    setWebsite(o.website);
    setInternalNotes(o.internalNotes);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactPerson.trim()) return;
    const now = new Date().toISOString();
    onSaveOrg({
      id: editing?.id ?? `org-${Date.now()}`,
      name: name.trim(),
      type: mode === 'partners' ? 'fleet_partner' : type,
      status,
      contactPerson: contactPerson.trim(),
      email: email.trim(),
      phone: phone.trim(),
      billingAddress: billingAddress.trim(),
      website: website.trim(),
      internalNotes: internalNotes.trim(),
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'partners' ? 'Fleet Partners' : 'Business Clients'}
        description={
          mode === 'partners'
            ? 'Approved third-party transportation providers supplying hybrid fleet capacity.'
            : 'Hotels, corporate accounts, senior living communities, and travel agencies.'
        }
        actions={
          <button type="button" onClick={openNew} className={buttonPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>{mode === 'partners' ? 'Add fleet partner' : 'Add business client'}</span>
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Primary Contact</th>
                <th className="py-3 px-4 text-right">
                  {mode === 'partners' ? 'Vehicles / Drivers' : 'Bookings'}
                </th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((org) => {
                const countText =
                  mode === 'partners'
                    ? `${store.vehicles.filter((v) => v.organizationId === org.id).length} / ${store.drivers.filter((d) => d.organizationId === org.id).length}`
                    : String(store.bookings.filter((b) => b.organizationId === org.id).length);
                return (
                  <tr key={org.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B172A]">{org.name}</p>
                      <p className="text-[11px] text-slate-500">{org.billingAddress}</p>
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700 whitespace-nowrap">
                      {org.type.replaceAll('_', ' ')}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0B172A]">{org.contactPerson}</p>
                      <p className="text-[11px] text-slate-500">{org.email}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0B172A]">
                      {countText}
                    </td>
                    <td className="py-3 px-4">
                      <OrgStatusBadge status={org.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(org)}
                        className="font-medium text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${editing.name}` : mode === 'partners' ? 'Add fleet partner' : 'Add business client'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Organization name" required>
                <input value={name} onChange={(e) => setName(e.target.value)} required className={inputClass} />
              </Field>
            </div>
            {mode === 'clients' && (
              <Field label="Organization type">
                <select value={type} onChange={(e) => setType(e.target.value as OrganizationType)} className={inputClass}>
                  <option value="hotel">Hotel</option>
                  <option value="corporate">Corporate</option>
                  <option value="senior_living">Senior Living</option>
                  <option value="travel_agency">Travel Agency</option>
                  <option value="other_business">Other Business</option>
                </select>
              </Field>
            )}
            <Field label="Status">
              <select value={status} onChange={(e) => setStatus(e.target.value as OrganizationStatus)} className={inputClass}>
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <Field label="Primary contact" required>
              <input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} required className={inputClass} />
            </Field>
            <Field label="Phone">
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Email">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Billing address">
                <input value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} className={inputClass} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Website">
                <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" className={inputClass} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Internal notes (Liberty Ride only)">
                <textarea rows={2} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} className={inputClass} />
              </Field>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className={buttonSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={buttonPrimaryClass}>
              Save organization
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================
   Partner Applications Review
   ============================================================ */
export function ApplicationsModule({
  store,
  onUpdateApplication,
}: {
  store: LibertyRideStore;
  onUpdateApplication: (id: string, status: ApplicationStatus, notes: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');

  const selected = store.partnerApplications.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Partner Applications"
        description="Manual review workflow for independent drivers, vehicle owners, and third-party fleets. No auto-approvals."
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Applicant &amp; Company</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Service Area</th>
                <th className="py-3 px-4 text-right">Fleet Size</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {store.partnerApplications.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0B172A]">{app.companyName || app.applicantName}</p>
                    <p className="text-[11px] text-slate-500">
                      {app.applicantName} · {app.email}
                    </p>
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-700 whitespace-nowrap">
                    {app.applicationType.replaceAll('_', ' ')}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{app.serviceArea}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0B172A]">
                    {app.fleetCount}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {formatDateTimeET(app.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <ApplicationStatusBadge status={app.status} />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(app.id);
                        setReviewNotes(app.reviewNotes);
                      }}
                      className="font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        title={selected ? `Review · ${selected.companyName || selected.applicantName}` : ''}
        subtitle={selected ? `${selected.applicantName} · ${selected.phone} · ${selected.email}` : ''}
        onClose={() => setSelectedId(null)}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <ApplicationStatusBadge status={selected.status} />
              <span className="text-xs text-slate-500 capitalize">
                {selected.applicationType.replaceAll('_', ' ')} · {selected.fleetCount} vehicle(s)
              </span>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-[#0B172A]">Service area: {selected.serviceArea}</p>
              <p>{selected.additionalInfo}</p>
            </div>
            <Field label="Reviewer notes">
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Document COI, license check, or follow-up steps..."
                className={inputClass}
              />
            </Field>
            <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-slate-200">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateApplication(selected.id, 'under_review', reviewNotes);
                    setSelectedId(null);
                  }}
                  className={buttonSecondaryClass}
                >
                  Mark Under Review
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateApplication(selected.id, 'rejected', reviewNotes);
                    setSelectedId(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-md hover:bg-red-50 cursor-pointer"
                >
                  Reject
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateApplication(selected.id, 'approved', reviewNotes);
                  setSelectedId(null);
                }}
                className={buttonPrimaryClass}
              >
                Approve &amp; create partner org
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ============================================================
   Pricing Rules & Billing Foundation
   ============================================================ */
export function PricingModule({
  store,
  onSaveRule,
}: {
  store: LibertyRideStore;
  onSaveRule: (rule: PricingRule) => void;
}) {
  const [editing, setEditing] = useState<PricingRule | null>(null);
  const [base, setBase] = useState('');
  const [airport, setAirport] = useState('');
  const [hourly, setHourly] = useState('');
  const [perMile, setPerMile] = useState('');
  const [payout, setPayout] = useState('');

  const openEdit = (r: PricingRule) => {
    setEditing(r);
    setBase((r.baseFareCents / 100).toFixed(2));
    setAirport((r.airportTransferFlatCents / 100).toFixed(2));
    setHourly((r.hourlyRateCents / 100).toFixed(2));
    setPerMile((r.perMileCents / 100).toFixed(2));
    setPayout(String(r.partnerPayoutPercent));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing & Billing Foundation"
        description="USD rate cards stored in integer cents. Initial release supports manual quotes; invoicing and payouts are prepared for Phase 4."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {store.pricingRules.map((rule) => (
          <div
            key={rule.id}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-slate-500">{VEHICLE_CATEGORY_LABELS[rule.vehicleCategory]}</p>
              <h2 className="text-base font-semibold text-[#0B172A] mt-0.5">{rule.label}</h2>
              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Airport flat (CVG)</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#0B172A]">
                    {formatCurrencyCents(rule.airportTransferFlatCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Base fare</dt>
                  <dd className="font-mono tabular-nums text-[#0B172A]">
                    {formatCurrencyCents(rule.baseFareCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Hourly charter</dt>
                  <dd className="font-mono tabular-nums text-[#0B172A]">
                    {formatCurrencyCents(rule.hourlyRateCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Per mile</dt>
                  <dd className="font-mono tabular-nums text-[#0B172A]">
                    {formatCurrencyCents(rule.perMileCents)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Additional stop</dt>
                  <dd className="font-mono tabular-nums text-[#0B172A]">
                    {formatCurrencyCents(rule.additionalStopCents)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100">
                  <dt className="text-slate-500">Partner payout share</dt>
                  <dd className="font-mono tabular-nums text-[#0B172A]">{rule.partnerPayoutPercent}%</dd>
                </div>
              </dl>
            </div>
            <button
              type="button"
              onClick={() => openEdit(rule)}
              className={`${buttonSecondaryClass} w-full text-xs py-1.5`}
            >
              Edit rate card
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h3 className="text-sm font-semibold text-[#0B172A]">Billing &amp; Payments Roadmap</h3>
        <p className="mt-1 text-xs text-slate-600 max-w-2xl">
          No credit card numbers are collected or stored in this application. Automated invoicing, corporate Net-30 billing accounts, Stripe payment links, and partner payouts are planned for Phase 4.
        </p>
      </div>

      <Modal
        open={Boolean(editing)}
        title={editing ? `Edit pricing · ${editing.label}` : ''}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              onSaveRule({
                ...editing,
                baseFareCents: Math.round(Number(base) * 100),
                airportTransferFlatCents: Math.round(Number(airport) * 100),
                hourlyRateCents: Math.round(Number(hourly) * 100),
                perMileCents: Math.round(Number(perMile) * 100),
                partnerPayoutPercent: Number(payout),
              });
              setEditing(null);
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <Field label="Airport flat (USD)">
                <input type="number" step="0.01" value={airport} onChange={(e) => setAirport(e.target.value)} className={`${inputClass} font-mono`} />
              </Field>
              <Field label="Base fare (USD)">
                <input type="number" step="0.01" value={base} onChange={(e) => setBase(e.target.value)} className={`${inputClass} font-mono`} />
              </Field>
              <Field label="Hourly rate (USD)">
                <input type="number" step="0.01" value={hourly} onChange={(e) => setHourly(e.target.value)} className={`${inputClass} font-mono`} />
              </Field>
              <Field label="Per mile (USD)">
                <input type="number" step="0.01" value={perMile} onChange={(e) => setPerMile(e.target.value)} className={`${inputClass} font-mono`} />
              </Field>
              <Field label="Partner payout (%)">
                <input type="number" min={0} max={100} value={payout} onChange={(e) => setPayout(e.target.value)} className={`${inputClass} font-mono`} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button type="button" onClick={() => setEditing(null)} className={buttonSecondaryClass}>Cancel</button>
              <button type="submit" className={buttonPrimaryClass}>Save rate card</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

/* ============================================================
   Customer Inquiries
   ============================================================ */
export function InquiriesModule({
  store,
  onUpdateStatus,
  onAddInquiry,
}: {
  store: LibertyRideStore;
  onUpdateStatus: (id: string, status: InquiryStatus) => void;
  onAddInquiry: (inq: Omit<CustomerInquiry, 'id' | 'createdAt' | 'status'>) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceInterest, setServiceInterest] = useState<ServiceType>('corporate_transportation');
  const [est, setEst] = useState('20–30 trips/month');
  const [message, setMessage] = useState('');

  return (
    <div className="space-y-5">
      <PageHeader
        title="B2B Inquiries"
        description="Inbound commercial account requests and partnership leads."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={buttonPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>Log inquiry</span>
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
        {store.inquiries.map((inq) => (
          <div key={inq.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[#0B172A]">{inq.organizationName}</h2>
                <InquiryStatusBadge status={inq.status} />
                <span className="text-xs text-slate-500">
                  {SERVICE_TYPE_LABELS[inq.serviceInterest]} · {inq.estimatedMonthlyTrips}
                </span>
              </div>
              <p className="text-xs text-slate-600">{inq.message}</p>
              <p className="text-[11px] text-slate-500">
                {inq.contactName} · {inq.email} · {inq.phone} · {formatDateTimeET(inq.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {inq.status !== 'in_progress' && (
                <button type="button" onClick={() => onUpdateStatus(inq.id, 'in_progress')} className={`${buttonSecondaryClass} text-xs py-1.5 px-3`}>
                  In progress
                </button>
              )}
              {inq.status !== 'converted' && (
                <button type="button" onClick={() => onUpdateStatus(inq.id, 'converted')} className={`${buttonPrimaryClass} text-xs py-1.5 px-3`}>
                  Mark converted
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} title="Log customer inquiry" onClose={() => setModalOpen(false)}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onAddInquiry({
              organizationName: orgName,
              contactName,
              email,
              phone,
              serviceInterest,
              estimatedMonthlyTrips: est,
              message,
            });
            setModalOpen(false);
            setOrgName('');
            setContactName('');
            setEmail('');
            setPhone('');
            setMessage('');
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Organization name" required>
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} required className={inputClass} />
            </Field>
            <Field label="Contact name" required>
              <input value={contactName} onChange={(e) => setContactName(e.target.value)} required className={inputClass} />
            </Field>
            <Field label="Email" required>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputClass} />
            </Field>
            <Field label="Phone">
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Service interest">
              <select value={serviceInterest} onChange={(e) => setServiceInterest(e.target.value as ServiceType)} className={inputClass}>
                {(Object.keys(SERVICE_TYPE_LABELS) as ServiceType[]).map((k) => (
                  <option key={k} value={k}>{SERVICE_TYPE_LABELS[k]}</option>
                ))}
              </select>
            </Field>
            <Field label="Estimated monthly volume">
              <input value={est} onChange={(e) => setEst(e.target.value)} className={inputClass} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Message" required>
                <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} required className={inputClass} />
              </Field>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className={buttonSecondaryClass}>Cancel</button>
            <button type="submit" className={buttonPrimaryClass}>Save inquiry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================
   Reports & Analytics (derived purely from active store)
   ============================================================ */
export function ReportsModule({ store }: { store: LibertyRideStore }) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const tz = store.settings.timezone;

  const filtered = useMemo(
    () =>
      store.bookings.filter((b) => {
        const key = getDateKeyInTimezone(b.pickupAtUtc, tz);
        if (dateFrom && key < dateFrom) return false;
        if (dateTo && key > dateTo) return false;
        return true;
      }),
    [store.bookings, dateFrom, dateTo, tz]
  );

  const quotedRevenueCents = filtered
    .filter((b) => b.status !== 'cancelled' && b.status !== 'no_show')
    .reduce((sum, b) => sum + (b.quotedPriceCents ?? b.estimatedPriceCents), 0);

  const completed = filtered.filter((b) => b.status === 'completed').length;
  const cancelled = filtered.filter((b) => b.status === 'cancelled').length;

  const byService = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of filtered) {
      const label = SERVICE_TYPE_LABELS[b.serviceType];
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, trips]) => ({
      name: name.replace(' Transportation', ''),
      trips,
    }));
  }, [filtered]);

  const byOrg = useMemo(() => {
    const map = new Map<string, { trips: number; revenueCents: number }>();
    for (const b of filtered) {
      const org = getOrgName(store.organizations, b.organizationId);
      const cur = map.get(org) ?? { trips: 0, revenueCents: 0 };
      cur.trips += 1;
      if (b.status !== 'cancelled') {
        cur.revenueCents += b.quotedPriceCents ?? b.estimatedPriceCents;
      }
      map.set(org, cur);
    }
    return Array.from(map.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenueCents - a.revenueCents);
  }, [filtered, store.organizations]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Calculated live from the active Demo Mode dataset. Do not represent fictional figures as live business results."
        actions={
          <div className="flex items-center gap-2">
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="Start date" className={`${inputClass} w-[142px] font-mono text-xs`} />
            <span className="text-xs text-slate-400">to</span>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="End date" className={`${inputClass} w-[142px] font-mono text-xs`} />
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Total bookings" value={filtered.length} />
        <MetricCard label="Completed trips" value={completed} />
        <MetricCard label="Cancelled trips" value={cancelled} />
        <MetricCard
          label="Quoted revenue (Demo)"
          value={formatCurrencyCents(quotedRevenueCents)}
          hint="Non-cancelled trips"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#0B172A] mb-4">Bookings by Service Type</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byService} margin={{ top: 8, right: 12, left: -16, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} angle={-18} textAnchor="end" interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="trips" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0B172A]">Bookings by Business Client</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {byOrg.map((row) => (
              <div key={row.name} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#0B172A] truncate">{row.name}</p>
                  <p className="text-slate-500 tabular-nums">{row.trips} booking(s)</p>
                </div>
                <span className="font-mono tabular-nums font-semibold text-[#0B172A]">
                  {formatCurrencyCents(row.revenueCents)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================================================
   Team & Invitations
   ============================================================ */
export function TeamModule({
  store,
  onInvite,
}: {
  store: LibertyRideStore;
  onInvite: (email: string, fullName: string, role: ActiveUserRole, orgId: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ActiveUserRole>('dispatcher');
  const [orgId, setOrgId] = useState('org-liberty');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Team & Access Management"
        description="Invite staff or business users with explicit platform and organization roles."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className={buttonPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>Invite user</span>
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-[#0B172A]">Active Members</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-5">Name</th>
                <th className="py-2.5 px-4">Organization</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {store.members.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-5">
                    <p className="font-semibold text-[#0B172A]">{m.fullName}</p>
                    <p className="text-[11px] text-slate-500">{m.email}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{getOrgName(store.organizations, m.organizationId)}</td>
                  <td className="py-3 px-4 text-slate-700">{ROLE_LABELS[m.role]}</td>
                  <td className="py-3 px-5 capitalize text-emerald-700 font-medium">{m.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-[#0B172A]">Pending Invitations ({store.invitations.length})</h2>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {store.invitations.map((inv) => (
            <div key={inv.id} className="px-5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[#0B172A]">{inv.fullName} · {inv.email}</p>
                <p className="text-slate-500">{ROLE_LABELS[inv.role]} · {getOrgName(store.organizations, inv.organizationId)}</p>
              </div>
              <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded capitalize">
                {inv.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} title="Invite team member" subtitle="No real email is sent while running in Demo Mode." onClose={() => setModalOpen(false)}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onInvite(email, fullName, role, orgId);
            setModalOpen(false);
            setFullName('');
            setEmail('');
          }}
        >
          <Field label="Full name" required>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClass} />
          </Field>
          <Field label="Work email" required>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputClass} />
          </Field>
          <Field label="Organization">
            <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className={inputClass}>
              {store.organizations.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Role">
            <select value={role} onChange={(e) => setRole(e.target.value as ActiveUserRole)} className={inputClass}>
              {(Object.keys(ROLE_LABELS) as ActiveUserRole[]).map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className={buttonSecondaryClass}>Cancel</button>
            <button type="submit" className={buttonPrimaryClass}>Create invitation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================
   Platform Settings
   ============================================================ */
export function SettingsModule({
  store,
  onSaveSettings,
  onResetDemo,
}: {
  store: LibertyRideStore;
  onSaveSettings: (s: PlatformSettings) => void;
  onResetDemo: () => void;
}) {
  const [settings, setSettings] = useState(store.settings);
  const [saved, setSaved] = useState(false);
  const supabaseStatus = getSupabaseConfigStatus();

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Platform Settings"
        description="Operational dispatch parameters, timezone defaults, and environment mode diagnostics."
      />

      <form
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSettings(settings);
          setSaved(true);
          setTimeout(() => setSaved(false), 3000);
        }}
      >
        <h2 className="text-sm font-semibold text-[#0B172A]">Dispatch &amp; Regional Configuration</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Company name">
            <input value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Display timezone">
            <select value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} className={inputClass}>
              <option value="America/New_York">America/New_York (Eastern Time)</option>
              <option value="America/Chicago">America/Chicago (Central Time)</option>
              <option value="UTC">UTC</option>
            </select>
          </Field>
          <Field label="Default trip duration (minutes)">
            <input type="number" min={15} max={240} value={settings.defaultTripDurationMinutes} onChange={(e) => setSettings({ ...settings, defaultTripDurationMinutes: Number(e.target.value) })} className={`${inputClass} font-mono`} />
          </Field>
          <Field label="Dispatch conflict buffer (minutes)">
            <input type="number" min={0} max={120} value={settings.dispatchBufferMinutes} onChange={(e) => setSettings({ ...settings, dispatchBufferMinutes: Number(e.target.value) })} className={`${inputClass} font-mono`} />
          </Field>
          <Field label="Dispatch email">
            <input value={settings.dispatchEmail} onChange={(e) => setSettings({ ...settings, dispatchEmail: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Dispatch phone">
            <input value={settings.dispatchPhone} onChange={(e) => setSettings({ ...settings, dispatchPhone: e.target.value })} className={inputClass} />
          </Field>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" className={buttonPrimaryClass}>Save settings</button>
          {saved && <span className="text-xs font-medium text-emerald-700">Settings saved locally.</span>}
        </div>
      </form>

      <PWAInstallButton variant="card" />

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
        <h2 className="text-sm font-semibold text-[#0B172A]">Data Provider &amp; Supabase Status</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-slate-500">Active mode</dt>
            <dd className="font-semibold text-[#0B172A] capitalize">{supabaseStatus.dataMode} Mode</dd>
          </div>
          <div>
            <dt className="text-slate-500">Supabase connection</dt>
            <dd className="font-medium text-[#0B172A]">
              {supabaseStatus.configured ? 'Environment variables present' : 'Not configured (using local Demo Mode)'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Public website</dt>
            <dd className="font-mono text-slate-700">{settings.publicWebsiteUrl}</dd>
          </div>
          <div>
            <dt className="text-slate-500">App deployment target</dt>
            <dd className="font-mono text-slate-700">{settings.appUrl}</dd>
          </div>
        </dl>
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Reset all local Demo Mode changes back to the seeded Northern Kentucky dataset.
          </p>
          <button type="button" onClick={onResetDemo} className={buttonSecondaryClass}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset demo data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
