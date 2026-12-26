import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  Driver,
  Organization,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
  VerificationStatus,
} from '../../types/domain';
import {
  VEHICLE_CATEGORY_LABELS,
  getDriverName,
  getOrgName,
} from '../../lib/validation/rules';
import {
  Field,
  Modal,
  PageHeader,
  VehicleStatusBadge,
  VerificationBadge,
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
} from '../ui/Primitives';

export function VehiclesModule({
  vehicles,
  drivers,
  organizations,
  canApprove,
  title = 'Fleet & Vehicles',
  description = 'Hybrid fleet inventory combining Liberty Ride vehicles and approved third-party partner vehicles.',
  fixedOrganizationId,
  showBanner = true,
  onSaveVehicle,
}: {
  vehicles: Vehicle[];
  drivers: Driver[];
  organizations: Organization[];
  canApprove: boolean;
  title?: string;
  description?: string;
  fixedOrganizationId?: string;
  showBanner?: boolean;
  onSaveVehicle: (vehicle: Vehicle) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(2025);
  const [color, setColor] = useState('Black');
  const [licensePlate, setLicensePlate] = useState('');
  const [capacity, setCapacity] = useState(6);
  const [category, setCategory] = useState<VehicleCategory>('suv');
  const [organizationId, setOrganizationId] = useState(fixedOrganizationId ?? 'org-liberty');
  const [status, setStatus] = useState<VehicleStatus>('pending');
  const [accessibilityFeatures, setAccessibilityFeatures] = useState('');
  const [insuranceVerification, setInsuranceVerification] = useState<VerificationStatus>('pending');
  const [registrationVerification, setRegistrationVerification] = useState<VerificationStatus>('pending');
  const [inspectionExpiresAt, setInspectionExpiresAt] = useState('2027-09-01');

  const visible = vehicles.filter((v) => {
    if (fixedOrganizationId && v.organizationId !== fixedOrganizationId) return false;
    if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
    return true;
  });

  const openNew = () => {
    setEditing(null);
    setMake('');
    setModel('');
    setYear(2025);
    setColor('Black');
    setLicensePlate('');
    setCapacity(6);
    setCategory('suv');
    setOrganizationId(fixedOrganizationId ?? 'org-liberty');
    setStatus(canApprove ? 'available' : 'pending');
    setAccessibilityFeatures('');
    setInsuranceVerification(canApprove ? 'verified' : 'pending');
    setRegistrationVerification(canApprove ? 'verified' : 'pending');
    setInspectionExpiresAt('2027-09-01');
    setModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    setMake(v.make);
    setModel(v.model);
    setYear(v.year);
    setColor(v.color);
    setLicensePlate(v.licensePlate);
    setCapacity(v.capacity);
    setCategory(v.category);
    setOrganizationId(v.organizationId);
    setStatus(v.status);
    setAccessibilityFeatures(v.accessibilityFeatures);
    setInsuranceVerification(v.insuranceVerification);
    setRegistrationVerification(v.registrationVerification);
    setInspectionExpiresAt(v.inspectionExpiresAt);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!make.trim() || !model.trim() || !licensePlate.trim()) return;
    const now = new Date().toISOString();
    const record: Vehicle = editing
      ? {
          ...editing,
          make: make.trim(),
          model: model.trim(),
          year,
          color: color.trim(),
          licensePlate: licensePlate.trim().toUpperCase(),
          capacity,
          category,
          organizationId: fixedOrganizationId ?? organizationId,
          status: canApprove ? status : editing.status,
          accessibilityFeatures: accessibilityFeatures.trim(),
          insuranceVerification: canApprove ? insuranceVerification : editing.insuranceVerification,
          registrationVerification: canApprove ? registrationVerification : editing.registrationVerification,
          inspectionExpiresAt,
          updatedAt: now,
        }
      : {
          id: `veh-${Date.now()}`,
          vehicleCode: `${fixedOrganizationId ? 'PRT' : 'LR'}-V${String(vehicles.length + 1).padStart(2, '0')}`,
          organizationId: fixedOrganizationId ?? organizationId,
          make: make.trim(),
          model: model.trim(),
          year,
          color: color.trim(),
          licensePlate: licensePlate.trim().toUpperCase(),
          capacity,
          category,
          status: canApprove ? status : 'pending',
          accessibilityFeatures: accessibilityFeatures.trim(),
          insuranceVerification: canApprove ? insuranceVerification : 'pending',
          registrationVerification: canApprove ? registrationVerification : 'pending',
          inspectionExpiresAt,
          defaultDriverId: null,
          createdAt: now,
          updatedAt: now,
        };
    onSaveVehicle(record);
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
            <span>{canApprove ? 'Add vehicle' : 'Submit vehicle'}</span>
          </button>
        }
      />

      {showBanner && !bannerFailed && (
        <div className="relative h-36 rounded-lg overflow-hidden border border-slate-200 bg-[#0B172A]">
          <img
            src="/src/assets/images/fleet_showcase_banner_1798249385977.jpg"
            alt="Liberty Ride hybrid executive sedan, SUV, and passenger van fleet"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover object-center opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B172A]/85 via-[#0B172A]/45 to-transparent flex items-center px-6">
            <div className="max-w-md text-white">
              <p className="text-xs font-medium text-[#E5C98B]">Dynamic Hybrid Fleet</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {visible.length} vehicles registered ·{' '}
                {visible.filter((v) => v.status === 'available').length} ready for dispatch
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {['all', 'sedan', 'suv', 'minivan', 'passenger_van'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoryFilter(c)}
            className={`min-h-[38px] px-3.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === c
                ? 'bg-[#0B172A] text-white border-[#0B172A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {c === 'all' ? 'All categories' : VEHICLE_CATEGORY_LABELS[c as VehicleCategory]}
          </button>
        ))}
      </div>

      {/* Mobile stacked vehicle cards */}
      <div className="md:hidden space-y-3">
        {visible.map((v) => (
          <article key={v.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B172A]">
                  {v.year} {v.make} {v.model}
                </p>
                <p className="text-xs text-slate-500 font-mono">
                  {v.vehicleCode} · {v.licensePlate} · {v.capacity} pax
                </p>
              </div>
              <VehicleStatusBadge status={v.status} />
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="truncate">
                {VEHICLE_CATEGORY_LABELS[v.category]} · {getOrgName(organizations, v.organizationId)}
              </p>
              <p className="text-slate-500">
                Driver: {getDriverName(drivers, v.defaultDriverId)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-[11px]">
              <span className="text-slate-500">Ins:</span>
              <VerificationBadge status={v.insuranceVerification} />
              <span className="ml-auto font-mono tabular-nums text-slate-500">
                Insp. {v.inspectionExpiresAt}
              </span>
            </div>
            <div className="flex gap-2">
              {canApprove && v.status === 'pending' && (
                <button
                  type="button"
                  onClick={() =>
                    onSaveVehicle({
                      ...v,
                      status: 'available',
                      insuranceVerification: 'verified',
                      registrationVerification: 'verified',
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className={`${buttonPrimaryClass} flex-1 text-xs bg-emerald-700 hover:bg-emerald-800`}
                >
                  Approve
                </button>
              )}
              <button
                type="button"
                onClick={() => openEdit(v)}
                className={`${buttonSecondaryClass} flex-1 text-xs`}
              >
                Edit
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Desktop vehicle table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Owner / Provider</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Cap.</th>
                <th className="py-3 px-4">Insurance</th>
                <th className="py-3 px-4">Inspection</th>
                <th className="py-3 px-4">Assigned Driver</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#0B172A]">
                      {v.year} {v.make} {v.model}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {v.vehicleCode} · {v.licensePlate} · {v.color}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {getOrgName(organizations, v.organizationId)}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {VEHICLE_CATEGORY_LABELS[v.category]}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0B172A]">
                    {v.capacity}
                  </td>
                  <td className="py-3 px-4">
                    <VerificationBadge status={v.insuranceVerification} />
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {v.inspectionExpiresAt}
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {getDriverName(drivers, v.defaultDriverId)}
                  </td>
                  <td className="py-3 px-4">
                    <VehicleStatusBadge status={v.status} />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    {canApprove && v.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveVehicle({
                            ...v,
                            status: 'available',
                            insuranceVerification: 'verified',
                            registrationVerification: 'verified',
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="font-medium text-emerald-700 hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(v)}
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
        title={editing ? `Edit vehicle · ${editing.licensePlate}` : canApprove ? 'Add vehicle' : 'Submit vehicle for approval'}
        subtitle={
          canApprove
            ? 'Verify insurance, registration, and inspection dates before setting Available.'
            : 'Partner vehicles remain Pending until reviewed and approved by Liberty Ride.'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Make" required>
              <input value={make} onChange={(e) => setMake(e.target.value)} placeholder="Cadillac" required className={inputClass} />
            </Field>
            <Field label="Model" required>
              <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Escalade ESV" required className={inputClass} />
            </Field>
            <Field label="Year" required>
              <input type="number" min={2018} max={2028} value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </Field>
            <Field label="Color">
              <input value={color} onChange={(e) => setColor(e.target.value)} className={inputClass} />
            </Field>
            <Field label="License plate" required>
              <input value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} placeholder="KY-LR205" required className={`${inputClass} font-mono uppercase`} />
            </Field>
            <Field label="Passenger capacity" required>
              <input type="number" min={1} max={15} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </Field>
            <Field label="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value as VehicleCategory)} className={inputClass}>
                {(Object.keys(VEHICLE_CATEGORY_LABELS) as VehicleCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {VEHICLE_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Inspection expiration">
              <input type="date" value={inspectionExpiresAt} onChange={(e) => setInspectionExpiresAt(e.target.value)} className={`${inputClass} font-mono`} />
            </Field>
            {!fixedOrganizationId && (
              <Field label="Owner / provider organization">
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
              <Field label="Accessibility features (optional)">
                <input value={accessibilityFeatures} onChange={(e) => setAccessibilityFeatures(e.target.value)} placeholder="Low-floor entry, walker stowage" className={inputClass} />
              </Field>
            </div>
            {canApprove && (
              <>
                <Field label="Vehicle status">
                  <select value={status} onChange={(e) => setStatus(e.target.value as VehicleStatus)} className={inputClass}>
                    <option value="pending">Pending</option>
                    <option value="available">Available</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </Field>
                <Field label="Insurance verification">
                  <select value={insuranceVerification} onChange={(e) => setInsuranceVerification(e.target.value as VerificationStatus)} className={inputClass}>
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="expired">Expired</option>
                  </select>
                </Field>
                <Field label="Registration verification">
                  <select value={registrationVerification} onChange={(e) => setRegistrationVerification(e.target.value as VerificationStatus)} className={inputClass}>
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="expired">Expired</option>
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
              {editing ? 'Save vehicle' : canApprove ? 'Add vehicle' : 'Submit for approval'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
