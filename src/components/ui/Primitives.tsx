import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type {
  ApplicationStatus,
  BookingStatus,
  DriverStatus,
  InquiryStatus,
  OrganizationStatus,
  VehicleStatus,
  VerificationStatus,
} from '../../types/domain';
import {
  BOOKING_STATUS_LABELS,
  DRIVER_STATUS_LABELS,
  VEHICLE_STATUS_LABELS,
} from '../../lib/validation/rules';

export function LibertyBrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#13233E" stroke="#C5A15A" strokeWidth="1.25" />
      <path
        d="M11 25V11H15V21.5H25V25H11Z"
        fill="#FFFFFF"
      />
      <path
        d="M19 11H25V17"
        stroke="#C5A15A"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 17.5L25 11"
        stroke="#C5A15A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

type StatusTone = 'neutral' | 'blue' | 'amber' | 'green' | 'red' | 'navy';

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'text-slate-700 bg-slate-100 border-slate-200',
  blue: 'text-blue-700 bg-blue-50 border-blue-200',
  amber: 'text-amber-800 bg-amber-50 border-amber-200',
  green: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  red: 'text-red-700 bg-red-50 border-red-200',
  navy: 'text-[#0B172A] bg-[#F7F1E3] border-[#E4D3AE]',
};

export function StatusTag({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: StatusTone;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium border rounded whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const toneMap: Record<BookingStatus, StatusTone> = {
    requested: 'amber',
    quoted: 'navy',
    confirmed: 'blue',
    dispatching: 'amber',
    assigned: 'blue',
    driver_en_route: 'blue',
    passenger_onboard: 'green',
    completed: 'green',
    cancelled: 'red',
    no_show: 'red',
  };
  return <StatusTag label={BOOKING_STATUS_LABELS[status]} tone={toneMap[status]} />;
}

export function DriverStatusBadge({ status }: { status: DriverStatus }) {
  const toneMap: Record<DriverStatus, StatusTone> = {
    pending: 'amber',
    active: 'green',
    on_trip: 'blue',
    offline: 'neutral',
    suspended: 'red',
  };
  return <StatusTag label={DRIVER_STATUS_LABELS[status]} tone={toneMap[status]} />;
}

export function VehicleStatusBadge({ status }: { status: VehicleStatus }) {
  const toneMap: Record<VehicleStatus, StatusTone> = {
    pending: 'amber',
    available: 'green',
    on_trip: 'blue',
    maintenance: 'amber',
    inactive: 'neutral',
  };
  return <StatusTag label={VEHICLE_STATUS_LABELS[status]} tone={toneMap[status]} />;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const map: Record<VerificationStatus, { label: string; tone: StatusTone }> = {
    verified: { label: 'Verified', tone: 'green' },
    pending: { label: 'Pending', tone: 'amber' },
    expired: { label: 'Expired', tone: 'red' },
    rejected: { label: 'Rejected', tone: 'red' },
  };
  return <StatusTag label={map[status].label} tone={map[status].tone} />;
}

export function OrgStatusBadge({ status }: { status: OrganizationStatus }) {
  const map: Record<OrganizationStatus, { label: string; tone: StatusTone }> = {
    pending: { label: 'Pending', tone: 'amber' },
    active: { label: 'Active', tone: 'green' },
    suspended: { label: 'Suspended', tone: 'red' },
    inactive: { label: 'Inactive', tone: 'neutral' },
  };
  return <StatusTag label={map[status].label} tone={map[status].tone} />;
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const map: Record<ApplicationStatus, { label: string; tone: StatusTone }> = {
    submitted: { label: 'Submitted', tone: 'amber' },
    under_review: { label: 'Under Review', tone: 'blue' },
    approved: { label: 'Approved', tone: 'green' },
    rejected: { label: 'Rejected', tone: 'red' },
  };
  return <StatusTag label={map[status].label} tone={map[status].tone} />;
}

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  const map: Record<InquiryStatus, { label: string; tone: StatusTone }> = {
    new: { label: 'New', tone: 'amber' },
    in_progress: { label: 'In Progress', tone: 'blue' },
    converted: { label: 'Converted', tone: 'green' },
    closed: { label: 'Closed', tone: 'neutral' },
  };
  return <StatusTag label={map[status].label} tone={map[status].tone} />;
}

export function MetricCard({
  label,
  value,
  hint,
  onClick,
}: {
  label: string;
  value: string | number;
  hint?: string;
  onClick?: () => void;
}) {
  const base =
    'w-full text-left bg-white border border-slate-200 rounded-lg px-5 py-4 transition-colors';
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${base} hover:border-blue-300 hover:bg-slate-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] cursor-pointer`}
      >
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold text-[#0B172A] tabular-nums font-mono tracking-tight">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-slate-500 truncate">{hint}</p>}
      </button>
    );
  }
  return (
    <div className={base}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold text-[#0B172A] tabular-nums font-mono tracking-tight">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500 truncate">{hint}</p>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-200">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B172A]">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-6 py-12 text-center">
      <h3 className="text-sm font-semibold text-[#0B172A]">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-[#1D4ED8] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  size = 'lg',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    size === 'md' ? 'max-w-lg' : size === 'xl' ? 'max-w-4xl' : 'max-w-2xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B172A]/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${widthClass} max-h-[90vh] bg-white border border-slate-200 rounded-lg shadow-xl flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-white shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0B172A] truncate">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  error,
  required,
  hint,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </span>
      {children}
      {hint && !error && <span className="block text-[11px] text-slate-500">{hint}</span>}
      {error && <span className="block text-[11px] text-red-600 font-medium">{error}</span>}
    </label>
  );
}

export const inputClass =
  'w-full px-3 py-2 text-sm text-[#1F2937] bg-white border border-slate-300 rounded-md placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors';

export const buttonPrimaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const buttonSecondaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#1F2937] bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const buttonDangerClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-md hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer';
