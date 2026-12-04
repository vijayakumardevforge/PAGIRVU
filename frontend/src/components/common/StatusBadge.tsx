import React from 'react';
import { formatEnumLabel } from '../../utils/format';

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  AVAILABLE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  OPEN: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  RECEIVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  FULFILLED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  DISCREPANCY_RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',

  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  REVISION_PROPOSED: 'bg-amber-50 text-amber-800 border-amber-200',
  PARTIALLY_ALLOCATED: 'bg-amber-50 text-amber-800 border-amber-200',
  PARTIALLY_FULFILLED: 'bg-amber-50 text-amber-800 border-amber-200',
  PARTIALLY_RECEIVED: 'bg-amber-50 text-amber-800 border-amber-200',
  REPORTED: 'bg-amber-50 text-amber-800 border-amber-200',
  SUSPENDED: 'bg-amber-50 text-amber-900 border-amber-300',

  HANDED_OVER: 'bg-sky-50 text-sky-800 border-sky-200',
  AWAITING_PROVIDER: 'bg-slate-100 text-slate-700 border-slate-200',
  PLANNED: 'bg-sky-50 text-sky-800 border-sky-200',
  SURPLUS: 'bg-forest-50 text-forest-800 border-forest-200',

  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  DISPUTED: 'bg-rose-50 text-rose-800 border-rose-200',
  DISCREPANCY_FLAGGED: 'bg-rose-50 text-rose-800 border-rose-200',
  EXPIRED: 'bg-rose-50 text-rose-800 border-rose-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-300',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-300',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300',
  SUPERSEDED: 'bg-slate-100 text-slate-500 border-slate-200',
};

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  className = '',
}) => {
  const style =
    STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style} ${className}`}
    >
      {label ?? formatEnumLabel(status)}
    </span>
  );
};
