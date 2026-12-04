import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileWarning,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { formatDateTime, formatEnumLabel } from '../../utils/format';

export const AdminDashboard: React.FC = () => {
  const { state } = useDemoApp();

  const submittedPending = state.organisations.filter(
    (o) => o.verificationStatus === 'PENDING' && o.submittedForReviewAt !== null,
  );
  const approvedCount = state.organisations.filter(
    (o) => o.verificationStatus === 'APPROVED',
  ).length;
  const rejectedCount = state.organisations.filter(
    (o) => o.verificationStatus === 'REJECTED',
  ).length;
  const suspendedCount = state.organisations.filter(
    (o) => o.organisationStatus === 'SUSPENDED',
  ).length;
  const totalOffers = state.foodDonations.length + state.goodsDonations.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Operations Dashboard"
        description="Verify submitted organisations, review private documents, manage account status, and monitor donation activity."
        actions={
          <Link
            to="/admin/verification"
            className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
          >
            Review Pending Queue ({submittedPending.length})
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Pending Applications"
          value={submittedPending.length}
          subtitle="Submitted for review"
          icon={Clock}
          tone="amber"
          to="/admin/verification"
        />
        <StatCard
          title="Approved Orgs"
          value={approvedCount}
          subtitle="Verified providers & NGOs"
          icon={CheckCircle2}
          tone="forest"
          to="/admin/providers"
        />
        <StatCard
          title="Rejected Applications"
          value={rejectedCount}
          subtitle="Awaiting correction"
          icon={FileWarning}
          tone="rose"
          to="/admin/verification?tab=REJECTED"
        />
        <StatCard
          title="Suspended Orgs"
          value={suspendedCount}
          subtitle="Sessions invalidated"
          icon={ShieldAlert}
          tone="rose"
          to="/admin/verification?tab=SUSPENDED"
        />
        <StatCard
          title="Total Donation Offers"
          value={totalOffers}
          subtitle="Food & Goods listings"
          icon={Utensils}
          tone="navy"
          to="/admin/food-donations"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">
              Submitted Applications Awaiting Review
            </h2>
            <Link
              to="/admin/verification"
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              Open Queue →
            </Link>
          </div>
          {submittedPending.length === 0 ? (
            <p className="text-sm text-slate-500">All submitted applications have been reviewed.</p>
          ) : (
            <div className="space-y-3">
              {submittedPending.map((org) => (
                <div
                  key={org.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{org.name}</p>
                    <p className="text-xs text-slate-500">
                      {org.organisationType} • Submitted {formatDateTime(org.submittedForReviewAt)}
                    </p>
                  </div>
                  <Link
                    to="/admin/verification"
                    className="rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-forest-800"
                  >
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">Recent Platform Activity</h2>
            <Link
              to="/admin/audit-history"
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              Audit History →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {state.auditRecords.slice(0, 5).map((rec) => (
              <div key={rec.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-navy-900">{rec.actorName}</span>
                  <StatusBadge status="PENDING" label={formatEnumLabel(rec.actionType)} />
                </div>
                <p className="mt-1 text-xs text-slate-600">{rec.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
