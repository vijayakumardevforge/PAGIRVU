import React from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  Coins,
  Package,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { formatCurrency, formatDateTime, formatEnumLabel } from '../../utils/format';

export const ManagerDashboard: React.FC = () => {
  const { state } = useDemoApp();

  const totalOrgs = state.organisations.length;
  const approvedOrgs = state.organisations.filter((o) => o.verificationStatus === 'APPROVED').length;
  const pendingOrgs = state.organisations.filter((o) => o.verificationStatus === 'PENDING').length;
  const suspendedOrgs = state.organisations.filter(
    (o) => o.organisationStatus === 'SUSPENDED',
  ).length;
  const totalFood = state.foodDonations.length;
  const totalGoods = state.goodsDonations.length;
  const reportedMoney = state.moneyDonations.reduce((sum, m) => sum + m.reportedAmount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manager / Owner Overview"
        description="Platform-wide oversight, Admin account supervision, and aggregate donation activity. (No direct access to private verification documents.)"
        actions={
          <Link
            to="/manager/admins"
            className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
          >
            Manage Admin Accounts
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Organisations"
          value={totalOrgs}
          subtitle="Providers & Trusts/NGOs"
          icon={Building2}
          tone="navy"
          to="/manager/organisations"
        />
        <StatCard
          title="Approved Organisations"
          value={approvedOrgs}
          subtitle="Verified for platform activity"
          icon={CheckCircle2}
          tone="forest"
          to="/manager/organisations?status=APPROVED"
        />
        <StatCard
          title="Pending Organisations"
          value={pendingOrgs}
          subtitle="Awaiting Admin review"
          icon={Clock}
          tone="amber"
          to="/manager/organisations?status=PENDING"
        />
        <StatCard
          title="Suspended Organisations"
          value={suspendedOrgs}
          subtitle="Restricted by Admin action"
          icon={ShieldAlert}
          tone="rose"
          to="/manager/organisations?orgStatus=SUSPENDED"
        />
        <StatCard
          title="Total Food Donations"
          value={totalFood}
          subtitle="Surplus & Planned listings"
          icon={Utensils}
          tone="forest"
          to="/manager/donations?cat=FOOD"
        />
        <StatCard
          title="Total Goods Donations"
          value={totalGoods}
          subtitle="Essential item offers"
          icon={Package}
          tone="sky"
          to="/manager/donations?cat=GOODS"
        />
        <StatCard
          title="Reported Money Contributions"
          value={formatCurrency(reportedMoney)}
          subtitle="External donor-reported total"
          icon={Coins}
          tone="amber"
          to="/manager/donations?cat=MONEY"
        />
        <StatCard
          title="Audit Events Logged"
          value={state.auditRecords.length}
          subtitle="Actor & timestamp trail"
          icon={Activity}
          tone="navy"
          to="/manager/audit-logs"
        />
      </div>

      {/* Recent Platform Activity */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-navy-900">Recent Platform Activity</h2>
          <Link
            to="/manager/audit-logs"
            className="text-xs font-semibold text-forest-800 hover:underline"
          >
            View All Audit Logs →
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {state.auditRecords.slice(0, 6).map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-navy-900">{rec.actorName}</span>
                  <StatusBadge status="PENDING" label={formatEnumLabel(rec.actionType)} />
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{rec.summary}</p>
              </div>
              <span className="shrink-0 text-xs text-slate-400">
                {formatDateTime(rec.actionTime)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
