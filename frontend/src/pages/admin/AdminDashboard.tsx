import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
} from 'lucide-react';
import {
  CategorySummaryBarChart,
  CategorySummaryDatum,
} from '../../components/charts/CategorySummaryBarChart';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { formatDateTime, formatEnumLabel } from '../../utils/format';

export const AdminDashboard: React.FC = () => {
  const { state } = useDemoApp();

  const submittedPending = state.organisations.filter(
    (o) => o.verificationStatus === 'PENDING' && Boolean(o.submittedForReviewAt),
  );
  const draftPendingCount = state.organisations.filter(
    (o) => o.verificationStatus === 'PENDING' && !o.submittedForReviewAt,
  ).length;
  const approvedOrgs = state.organisations.filter(
    (o) => o.verificationStatus === 'APPROVED',
  ).length;
  const suspendedOrgs = state.organisations.filter(
    (o) => o.organisationStatus === 'SUSPENDED',
  ).length;

  const flaggedHandovers =
    state.foodHandovers.filter((h) => h.discrepancyFlagged).length +
    state.goodsHandovers.filter((h) => h.discrepancyFlagged).length;
  const disputedMoneyCount = state.moneyDonations.filter(
    (m) => m.confirmationStatus === 'DISPUTED',
  ).length;

  const summaryData = useMemo<CategorySummaryDatum[]>(
    () => [
      { name: 'Food', count: state.foodDonations.length, color: '#126B43' },
      { name: 'Goods', count: state.goodsDonations.length, color: '#D97706' },
      { name: 'Money', count: state.moneyDonations.length, color: '#285D99' },
    ],
    [state.foodDonations.length, state.goodsDonations.length, state.moneyDonations.length],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#182329]">
            Admin Verification &amp; Operations
          </h1>
          <p className="mt-0.5 text-[14px] text-[#64716D]">
            Review submitted verification documents, oversee active Providers &amp; NGOs, and monitor donation records.
          </p>
        </div>
        <Link to="/admin/verification" className="pg-btn-primary shrink-0">
          <FileCheck2 className="h-4 w-4" />
          Open Verification Queue ({submittedPending.length})
        </Link>
      </div>

      {/* 4 Focused KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Submitted for Review"
          value={submittedPending.length}
          subtitle={`${draftPendingCount} draft org(s) not yet submitted`}
          icon={Clock}
          tone="amber"
          to="/admin/verification"
        />
        <StatCard
          title="Approved Organisations"
          value={approvedOrgs}
          subtitle="Verified to participate"
          icon={CheckCircle2}
          tone="forest"
          to="/admin/providers"
        />
        <StatCard
          title="Total Registered Orgs"
          value={state.organisations.length}
          subtitle={`${suspendedOrgs} currently suspended`}
          icon={Building2}
          tone="navy"
          to="/admin/ngos"
        />
        <StatCard
          title="Flags &amp; Disputes"
          value={flaggedHandovers + disputedMoneyCount}
          subtitle={`${flaggedHandovers} handover · ${disputedMoneyCount} money`}
          icon={ShieldAlert}
          tone="rose"
          to="/admin/money-records"
        />
      </div>

      {/* Two-Column Operations Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Submitted Verification Queue */}
        <section className="xl:col-span-7 flex flex-col rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E9E6] px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#182329]">
                Submitted Verification Queue
              </h2>
              <p className="text-[12px] text-[#64716D]">
                Organisations awaiting document review and approval decision
              </p>
            </div>
            <Link
              to="/admin/verification"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#126B43] hover:text-[#0E5837]"
            >
              Review All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {submittedPending.length === 0 ? (
            <div className="p-6">
              <div className="rounded-lg border border-[#C6E6CC] bg-[#DFF2E3]/60 px-4 py-3 text-[13px] font-medium text-[#176B3C]">
                All submitted organisations have been reviewed. ({draftPendingCount} draft registration still uploading documents.)
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead className="pg-table-head">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Organisation</th>
                    <th className="px-5 py-3 font-semibold">Type &amp; Docs</th>
                    <th className="px-5 py-3 font-semibold">Submitted</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F3]">
                  {submittedPending.map((org) => {
                    const docCount = state.verificationDocuments.filter(
                      (d) => d.organisationId === org.id && d.reviewStatus !== 'SUPERSEDED',
                    ).length;
                    return (
                      <tr key={org.id} className="hover:bg-[#F7F8F6]/70">
                        <td className="px-5 py-3.5">
                          <Link
                            to={`/admin/organisations/${org.id}`}
                            className="font-semibold text-[#182329] hover:text-[#126B43] hover:underline"
                          >
                            {org.name}
                          </Link>
                          <div className="text-[11px] text-[#64716D]">
                            {org.contactPerson} • {org.city}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="text-[12px] font-medium text-[#182329]">
                            {org.organisationType}
                          </div>
                          <div className="text-[11px] text-[#64716D]">{docCount} document(s)</div>
                        </td>
                        <td className="px-5 py-3.5 text-[12px] text-[#64716D] whitespace-nowrap">
                          {formatDateTime(org.submittedForReviewAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            to="/admin/verification"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0E5837]"
                          >
                            Inspect
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right: Category Breakdown & Platform Activity */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="flex items-center justify-between pb-2">
              <div>
                <h2 className="text-[15px] font-semibold text-[#182329]">Monitoring Overview</h2>
                <p className="text-[12px] text-[#64716D]">Food, Goods, and external Money records</p>
              </div>
              <Link
                to="/admin/reports"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                Reports →
              </Link>
            </div>
            <CategorySummaryBarChart data={summaryData} height={190} />
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E5E9E6] pt-3 text-center text-[12px]">
              <Link
                to="/admin/food-donations"
                className="rounded-lg bg-[#F7F8F6] px-2 py-1.5 hover:bg-[#EEF2EE]"
              >
                <span className="font-semibold text-[#126B43]">{state.foodDonations.length}</span>{' '}
                Food
              </Link>
              <Link
                to="/admin/goods-donations"
                className="rounded-lg bg-[#F7F8F6] px-2 py-1.5 hover:bg-[#EEF2EE]"
              >
                <span className="font-semibold text-[#D97706]">{state.goodsDonations.length}</span>{' '}
                Goods
              </Link>
              <Link
                to="/admin/money-records"
                className="rounded-lg bg-[#F7F8F6] px-2 py-1.5 hover:bg-[#EEF2EE]"
              >
                <span className="font-semibold text-[#285D99]">{state.moneyDonations.length}</span>{' '}
                Money
              </Link>
            </div>
          </section>

          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#94600A]" />
                <h2 className="text-[15px] font-semibold text-[#182329]">Recent Audit Activity</h2>
              </div>
              <Link
                to="/admin/audit-history"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                Full History →
              </Link>
            </div>
            <div className="divide-y divide-[#F1F5F3]">
              {state.auditRecords.slice(0, 4).map((rec) => (
                <div key={rec.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#182329]">{rec.actorName}</span>
                    <StatusBadge status="PENDING" label={formatEnumLabel(rec.actionType)} />
                  </div>
                  <p className="mt-1 text-[12px] text-[#64716D] line-clamp-1">{rec.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
