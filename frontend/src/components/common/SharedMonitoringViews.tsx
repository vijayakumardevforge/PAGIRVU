import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { useToast } from '../../context/ToastContext';
import { usePagination } from '../../hooks/usePagination';
import { formatCurrency, formatDateTime, formatEnumLabel, ROLE_LABELS } from '../../utils/format';
import { Pagination } from '../common/Pagination';
import { StatusBadge } from '../common/StatusBadge';
import {
  DonationTrendsChart,
  MoneyComparisonChart,
  OrganisationStatusChart,
} from '../charts/DashboardCharts';

export const SharedAuditLogsView: React.FC<{ title?: string }> = ({
  title = 'Platform Audit Logs',
}) => {
  const { state } = useDemoApp();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return state.auditRecords.filter((rec) => {
      const matchesRole = roleFilter === 'ALL' || rec.actorRole === roleFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        rec.actorName.toLowerCase().includes(q) ||
        rec.actionType.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q);
      return matchesRole && matchesSearch;
    });
  }, [state.auditRecords, search, roleFilter]);

  const { page, setPage, totalPages, totalItems, paginatedItems } = usePagination(filtered, 8);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-navy-900">{title}</h2>
          <p className="text-xs text-slate-500">
            Immutable action log capturing actor, target, action, and timestamp (no passwords or secrets stored).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor or action..."
              className="rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-sm focus:border-forest-700 focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-forest-700 focus:outline-none"
          >
            <option value="ALL">All Roles</option>
            <option value="MANAGER_OWNER">Manager / Owner</option>
            <option value="ADMIN">Admin</option>
            <option value="PROVIDER">Provider</option>
            <option value="NGO">Trust / NGO</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2.5 pr-4">Timestamp</th>
              <th className="py-2.5 pr-4">Actor</th>
              <th className="py-2.5 pr-4">Role</th>
              <th className="py-2.5 pr-4">Action</th>
              <th className="py-2.5">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedItems.map((rec) => (
              <tr key={rec.id} className="hover:bg-slate-50/80">
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-500">
                  {formatDateTime(rec.actionTime)}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 font-medium text-navy-900">
                  {rec.actorName}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-600">
                  {rec.actorRole === 'SYSTEM' ? 'System' : ROLE_LABELS[rec.actorRole]}
                </td>
                <td className="whitespace-nowrap py-3 pr-4">
                  <StatusBadge status="PENDING" label={formatEnumLabel(rec.actionType)} />
                </td>
                <td className="py-3 text-xs leading-relaxed text-slate-700">{rec.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} />
    </div>
  );
};

export const SharedReportsPanel: React.FC = () => {
  const { state } = useDemoApp();
  const { addToast } = useToast();

  const trendData = useMemo(() => {
    const foodTotal = state.foodDonations.reduce((s, f) => s + f.totalQuantity, 0);
    const goodsTotal = state.goodsDonations.reduce((s, g) => s + g.totalQuantity, 0);
    return [
      { label: 'Week 1', foodServings: 120, goodsUnits: 95 },
      { label: 'Week 2', foodServings: 185, goodsUnits: 140 },
      { label: 'Week 3', foodServings: 260, goodsUnits: 210 },
      { label: 'Current', foodServings: foodTotal, goodsUnits: goodsTotal },
    ];
  }, [state.foodDonations, state.goodsDonations]);

  const moneyChartData = useMemo(() => {
    const ngos = state.organisations.filter((o) => o.organisationType === 'NGO');
    return ngos
      .map((ngo) => {
        const recs = state.moneyDonations.filter((m) => m.ngoOrganisationId === ngo.id);
        return {
          ngo: ngo.name.replace(' Trust', '').replace(' NGO', ''),
          reported: recs.reduce((s, m) => s + m.reportedAmount, 0),
          confirmed: recs
            .filter((m) => m.confirmationStatus === 'CONFIRMED')
            .reduce((s, m) => s + (m.confirmedAmount ?? 0), 0),
        };
      })
      .filter((d) => d.reported > 0 || d.confirmed > 0);
  }, [state.organisations, state.moneyDonations]);

  const orgChartData = useMemo(() => {
    return [
      {
        name: 'Approved & Active',
        value: state.organisations.filter(
          (o) => o.verificationStatus === 'APPROVED' && o.organisationStatus === 'ACTIVE',
        ).length,
      },
      {
        name: 'Pending Review',
        value: state.organisations.filter((o) => o.verificationStatus === 'PENDING').length,
      },
      {
        name: 'Rejected',
        value: state.organisations.filter((o) => o.verificationStatus === 'REJECTED').length,
      },
      {
        name: 'Suspended / Inactive',
        value: state.organisations.filter((o) => o.organisationStatus !== 'ACTIVE').length,
      },
    ].filter((x) => x.value > 0);
  }, [state.organisations]);

  const totalReportedMoney = state.moneyDonations.reduce((s, m) => s + m.reportedAmount, 0);
  const totalConfirmedMoney = state.moneyDonations
    .filter((m) => m.confirmationStatus === 'CONFIRMED')
    .reduce((s, m) => s + (m.confirmedAmount ?? 0), 0);
  const totalDisputedMoney = state.moneyDonations
    .filter((m) => m.confirmationStatus === 'DISPUTED')
    .reduce((s, m) => s + m.reportedAmount, 0);

  const totalFoodDistributed = state.foodDistributions.reduce((s, d) => s + d.distributedQuantity, 0);
  const totalGoodsDistributed = state.goodsDistributions.reduce((s, d) => s + d.distributedQuantity, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-navy-900">
            Phase 5 Monitoring Summary (Demo Data)
          </h2>
          <p className="text-xs text-slate-500">
            Reuses Phase 2 Food and Phase 3 Goods handover confirmations; clearly distinguishes donor-reported vs. NGO-confirmed external money.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            addToast({
              type: 'info',
              title: 'Simulated CSV Report Export',
              description: 'Report export generated in prototype mode (no backend file written).',
            })
          }
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-navy-900 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export Summary (Demo)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Food Distributed (Confirmed Receipts)</p>
          <p className="mt-1 text-2xl font-bold text-forest-900">{totalFoodDistributed} units</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Goods Distributed (Confirmed Receipts)</p>
          <p className="mt-1 text-2xl font-bold text-navy-900">{totalGoodsDistributed} units</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Donor-Reported Money (All)</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{formatCurrency(totalReportedMoney)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">NGO-Confirmed Money (Verified)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {formatCurrency(totalConfirmedMoney)}
          </p>
          <p className="mt-0.5 text-[11px] text-rose-600">
            Disputed: {formatCurrency(totalDisputedMoney)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Donation Volume Trends (Illustrative + Live Prototype State)
          </h3>
          <DonationTrendsChart data={trendData} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">
            Direct Money: Donor-Reported vs. NGO-Confirmed
          </h3>
          <MoneyComparisonChart data={moneyChartData} />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-navy-900">
          Organisation Verification &amp; Status Breakdown
        </h3>
        <OrganisationStatusChart data={orgChartData} />
      </div>
    </div>
  );
};
