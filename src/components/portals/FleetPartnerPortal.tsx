import React from 'react';
import type {
  DemoUserSession,
  Driver,
  LibertyRideStore,
  Vehicle,
} from '../../types/domain';
import { formatDateTimeET, getDriverName } from '../../lib/validation/rules';
import { DriversModule } from '../drivers/DriversModule';
import { VehiclesModule } from '../vehicles/VehiclesModule';
import {
  BookingStatusBadge,
  MetricCard,
  OrgStatusBadge,
  PageHeader,
} from '../ui/Primitives';

export function FleetPartnerPortal({
  activeView,
  session,
  store,
  onSaveDriver,
  onSaveVehicle,
}: {
  activeView: string;
  session: DemoUserSession;
  store: LibertyRideStore;
  onSaveDriver: (driver: Driver) => void;
  onSaveVehicle: (vehicle: Vehicle) => void;
}) {
  const orgId = session.organizationId;
  const org = store.organizations.find((o) => o.id === orgId);
  const myDrivers = store.drivers.filter((d) => d.organizationId === orgId);
  const myVehicles = store.vehicles.filter((v) => v.organizationId === orgId);
  const myDriverIds = new Set(myDrivers.map((d) => d.id));
  const myTrips = store.bookings.filter(
    (b) => b.assignedDriverId && myDriverIds.has(b.assignedDriverId)
  );

  if (activeView === 'vehicles') {
    return (
      <VehiclesModule
        vehicles={myVehicles}
        drivers={myDrivers}
        organizations={store.organizations}
        canApprove={false}
        fixedOrganizationId={orgId}
        showBanner={false}
        title="My Fleet Vehicles"
        description="New vehicles submitted here remain Pending until verified and approved by Liberty Ride."
        onSaveVehicle={onSaveVehicle}
      />
    );
  }

  if (activeView === 'drivers') {
    return (
      <DriversModule
        drivers={myDrivers}
        organizations={store.organizations}
        canApprove={false}
        fixedOrganizationId={orgId}
        title="My Fleet Drivers"
        description="Partners cannot self-approve drivers. Submissions stay Pending until Liberty Ride completes compliance checks."
        onSaveDriver={onSaveDriver}
      />
    );
  }

  if (activeView === 'profile') {
    return (
      <div className="space-y-5 max-w-3xl">
        <PageHeader
          title={org?.name ?? 'Fleet Partner Profile'}
          description="Approved third-party transportation provider account."
          actions={org ? <OrgStatusBadge status={org.status} /> : undefined}
        />
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Contact Person</dt>
              <dd className="font-medium text-[#0B172A]">{org?.contactPerson}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="text-slate-700">{org?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="text-slate-700">{org?.phone}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Address</dt>
              <dd className="text-slate-700">{org?.billingAddress}</dd>
            </div>
          </dl>
        </div>
      </div>
    );
  }

  if (activeView === 'trips' || activeView === 'history') {
    const filteredTrips =
      activeView === 'history'
        ? myTrips.filter((b) => ['completed', 'cancelled', 'no_show'].includes(b.status))
        : myTrips.filter((b) => !['completed', 'cancelled', 'no_show'].includes(b.status));
    return (
      <div className="space-y-5">
        <PageHeader
          title={activeView === 'history' ? 'Partner Trip History' : 'Assigned Transportation Requests'}
          description="Trips dispatched to drivers and vehicles owned by your organization."
        />
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {filteredTrips.length === 0 ? (
            <p className="p-8 text-sm text-slate-500 text-center">No trips in this view.</p>
          ) : (
            filteredTrips.map((b) => (
              <div key={b.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#0B172A]">
                    <span className="font-mono text-xs text-[#2563EB] mr-2">{b.reference}</span>
                    {b.pickupAddress} → {b.dropoffAddress}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDateTimeET(b.pickupAtUtc)} · Driver: {getDriverName(myDrivers, b.assignedDriverId)}
                  </p>
                </div>
                <BookingStatusBadge status={b.status} />
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={org?.name ?? 'Fleet Partner Dashboard'}
        description="Scoped strictly to your partner organization, vehicles, drivers, and assigned requests."
        actions={org ? <OrgStatusBadge status={org.status} /> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="My vehicles" value={myVehicles.length} hint={`${myVehicles.filter((v) => v.status === 'pending').length} pending approval`} />
        <MetricCard label="Available vehicles" value={myVehicles.filter((v) => v.status === 'available').length} />
        <MetricCard label="My drivers" value={myDrivers.length} hint={`${myDrivers.filter((d) => d.status === 'pending').length} pending approval`} />
        <MetricCard label="Assigned trips" value={myTrips.length} />
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 text-xs text-slate-600">
        New vehicles and drivers submitted in the Fleet Partner Portal remain in <strong>Pending</strong> status until reviewed and approved by Liberty Ride operations. Partner organizations cannot approve their own records.
      </div>
    </div>
  );
}
