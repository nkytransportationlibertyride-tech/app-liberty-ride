import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  Driver,
  DriverStatus,
  Organization,
  VerificationStatus,
} from '../../types/domain';
import { getOrgName } from '../../lib/validation/rules';
import {
  DriverStatusBadge,
  Field,
  Modal,
  PageHeader,
  VerificationBadge,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';

export function DriversModule({
  drivers,
  organizations,
  canApprove,
  title = 'Drivers',
  description = 'Manage company and partner drivers, verification status, and availability.',
  fixedOrganizationId,
  onSaveDriver,
}: {
  drivers: Driver[];
  organizations: Organization[];
  canApprove: boolean;
  title?: string;
  description?: string;
  fixedOrganizationId?: string;
  onSaveDriver: (driver: Driver) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editing, setEditing] = useState<Driver | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [organizationId, setOrganizationId] = useState(fixedOrganizationId ?? 'org-liberty');
  const [serviceArea, setServiceArea] = useState('CVG · Covington · Downtown Cincinnati');
  const [status, setStatus] = useState<DriverStatus>('pending');
  const [licenseVerification, setLicenseVerification] = useState<VerificationStatus>('pending');
  const [backgroundCheck, setBackgroundCheck] = useState<VerificationStatus>('pending');

  const visibleDrivers = drivers.filter((d) => {
    if (fixedOrganizationId && d.organizationId !== fixedOrganizationId) return false;
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    return true;
  });

  const openNew = () => {
    setEditing(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setOrganizationId(fixedOrganizationId ?? 'org-liberty');
    setServiceArea('CVG · Florence · Covington');
    setStatus(canApprove ? 'active' : 'pending');
    setLicenseVerification('pending');
    setBackgroundCheck('pending');
    setModalOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditing(d);
    setFullName(d.fullName);
    setPhone(d.phone);
    setEmail(d.email);
    setOrganizationId(d.organizationId);
    setServiceArea(d.serviceArea);
    setStatus(d.status);
    setLicenseVerification(d.licenseVerification);
    setBackgroundCheck(d.backgroundCheck);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !email.trim()) return;
    const now = new Date().toISOString();
    const record: Driver = editing
      ? {
          ...editing,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          organizationId: fixedOrganizationId ?? organizationId,
          serviceArea: serviceArea.trim(),
          status: canApprove ? status : editing.status,
          licenseVerification: canApprove ? licenseVerification : editing.licenseVerification,
          backgroundCheck: canApprove ? backgroundCheck : editing.backgroundCheck,
          isAvailable: (canApprove ? status : editing.status) === 'active',
          updatedAt: now,
        }
      : {
          id: `drv-${Date.now()}`,
          driverCode: `DRV-${101 + drivers.length}`,
          profileId: null,
          organizationId: fixedOrganizationId ?? organizationId,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          status: canApprove ? status : 'pending',
          licenseVerification: canApprove ? licenseVerification : 'pending',
          backgroundCheck: canApprove ? backgroundCheck : 'pending',
          serviceArea: serviceArea.trim(),
          isAvailable: canApprove && status === 'active',
          availabilityNotes: canApprove
            ? 'Added by Liberty Ride operations.'
            : 'Submitted by fleet partner; pending Liberty Ride approval.',
          completedTripsCount: 0,
          createdAt: now,
          updatedAt: now,
        };
    onSaveDriver(record);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        actions={
          <button type="button" onClick={openNew} className={buttonPrimaryClass}>
            <Plus className="w-4 h-4" />
            <span>{canApprove ? 'Add driver' : 'Submit driver'}</span>
          </button>
        }
      />

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {['all', 'active', 'on_trip', 'pending', 'offline', 'suspended'].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`min-h-[38px] px-3.5 text-xs font-medium rounded-full border transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === s
                ? 'bg-[#0B172A] text-white border-[#0B172A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {s === 'all' ? 'All drivers' : s.replaceAll('_', ' ')}
          </button>
        ))}
      </div>

      {/* Mobile stacked driver cards */}
      <div className="md:hidden space-y-3">
        {visibleDrivers.map((d) => (
          <article key={d.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B172A]">{d.fullName}</p>
                <p className="text-xs text-slate-500 font-mono">
                  {d.driverCode} · {d.phone}
                </p>
              </div>
              <DriverStatusBadge status={d.status} />
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="truncate">{getOrgName(organizations, d.organizationId)}</p>
              <p className="text-slate-500">{d.serviceArea}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-[11px]">
              <span className="text-slate-500">License:</span>
              <VerificationBadge status={d.licenseVerification} />
              <span className="text-slate-500 ml-1">BG:</span>
              <VerificationBadge status={d.backgroundCheck} />
              <span className="ml-auto font-mono tabular-nums text-slate-600">
                {d.completedTripsCount} trips
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {canApprove && d.status === 'pending' && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveDriver({
                      ...d,
                      status: 'active',
                      isAvailable: true,
                      licenseVerification: 'verified',
                      backgroundCheck: 'verified',
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className={`${buttonPrimaryClass} flex-1 text-xs bg-emerald-700 hover:bg-emerald-800`}
                >
                  Approve
                </button>
              )}
              {canApprove && d.status === 'active' && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveDriver({
                      ...d,
                      status: 'suspended',
                      isAvailable: false,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  Suspend
                </button>
              )}
              <button
                type="button"
                onClick={() => openEdit(d)}
                className={`${buttonSecondaryClass} flex-1 text-xs`}
              >
                Edit
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Desktop driver table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Driver</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Service Area</th>
                <th className="py-3 px-4">License</th>
                <th className="py-3 px-4">Background</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Completed</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleDrivers.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0B172A]">{d.fullName}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {d.driverCode} · {d.phone}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {getOrgName(organizations, d.organizationId)}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{d.serviceArea}</td>
                  <td className="py-3 px-4">
                    <VerificationBadge status={d.licenseVerification} />
                  </td>
                  <td className="py-3 px-4">
                    <VerificationBadge status={d.backgroundCheck} />
                  </td>
                  <td className="py-3 px-4">
                    <DriverStatusBadge status={d.status} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0B172A]">
                    {d.completedTripsCount}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    {canApprove && d.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveDriver({
                            ...d,
                            status: 'active',
                            isAvailable: true,
                            licenseVerification: 'verified',
                            backgroundCheck: 'verified',
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="font-medium text-emerald-700 hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {canApprove && d.status === 'active' && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveDriver({
                            ...d,
                            status: 'suspended',
                            isAvailable: false,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="font-medium text-red-700 hover:underline cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(d)}
                      className="font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit driver · ${editing.driverCode}` : canApprove ? 'Add driver' : 'Submit driver for approval'}
        subtitle={
          canApprove
            ? 'No SSNs or unnecessary sensitive identity documents are stored in this platform.'
            : 'Partner-submitted drivers remain Pending until approved by Liberty Ride operations.'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full name" required>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClass} />
            </Field>
            <Field label="Phone" required>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required className={inputClass} />
            </Field>
            <Field label="Email" required>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputClass} />
            </Field>
            {!fixedOrganizationId && (
              <Field label="Provider organization">
                <select value={organizationId} onChange={(e) => setOrganizationId(e.target.value)} className={inputClass}>
                  {organizations
                    .filter((o) => o.type === 'internal' || o.type === 'fleet_partner')
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            <div className="sm:col-span-2">
              <Field label="Service area">
                <input value={serviceArea} onChange={(e) => setServiceArea(e.target.value)} className={inputClass} />
              </Field>
            </div>
            {canApprove && (
              <>
                <Field label="Driver status">
                  <select value={status} onChange={(e) => setStatus(e.target.value as DriverStatus)} className={inputClass}>
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                    <option value="offline">Offline</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </Field>
                <Field label="License verification">
                  <select
                    value={licenseVerification}
                    onChange={(e) => setLicenseVerification(e.target.value as VerificationStatus)}
                    className={inputClass}
                  >
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="expired">Expired</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </Field>
                <Field label="Background check">
                  <select
                    value={backgroundCheck}
                    onChange={(e) => setBackgroundCheck(e.target.value as VerificationStatus)}
                    className={inputClass}
                  >
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="expired">Expired</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </Field>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className={buttonSecondaryClass}>
              Cancel
            </button>
            <button type="submit" className={buttonPrimaryClass}>
              {editing ? 'Save changes' : canApprove ? 'Create driver' : 'Submit for approval'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
