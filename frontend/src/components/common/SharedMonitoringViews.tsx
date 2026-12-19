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
    <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-navy-900">{title}</h2>
          <p className="text-xs text-[#64716D]">
            Immutable action log capturing actor, target, action, and timestamp (no passwords or secrets stored).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7E8985]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor or action..."
              className="rounded-lg border border-[#D8DFDA] bg-white py-1.5 pl-8 pr-3 text-sm focus:border-forest-700 focus:outline-none"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-sm focus:border-forest-700 focus:outline-none"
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
            <tr className="border-b border-[#E5E9E6] text-xs font-semibold uppercase tracking-wider text-[#64716D]">
              <th className="py-2.5 pr-4">Timestamp</th>
              <th className="py-2.5 pr-4">Actor</th>
              <th className="py-2.5 pr-4">Role</th>
              <th className="py-2.5 pr-4">Action</th>
              <th className="py-2.5">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F3]">
            {paginatedItems.map((rec) => (
              <tr key={rec.id} className="hover:bg-[#F7F8F6]/80">
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-[#64716D]">
                  {formatDateTime(rec.actionTime)}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 font-medium text-navy-900">
                  {rec.actorName}
                </td>
                <td className="whitespace-nowrap py-3 pr-4 text-xs text-[#64716D]">
                  {rec.actorRole === 'SYSTEM' ? 'System' : ROLE_LABELS[rec.actorRole]}
                </td>
                <td className="whitespace-nowrap py-3 pr-4">
                  <StatusBadge status="PENDING" label={formatEnumLabel(rec.actionType)} />
                </td>
                <td className="py-3 text-xs leading-relaxed text-[#46524E]">{rec.summary}</td>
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
    const byMonth = new Map<
      string,
      { label: string; sortKey: string; foodServings: number; goodsUnits: number }
    >();
    const addPoint = (createdAt: string, kind: 'FOOD' | 'GOODS', qty: number) => {
      const d = new Date(createdAt);
      if (Number.isNaN(d.getTime())) return;
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
      }).formatToParts(d);
      const yr = parts.find((p) => p.type === 'year')?.value ?? '2026';
      const mo = parts.find((p) => p.type === 'month')?.value ?? '01';
      const sortKey = `${yr}-${mo}`;
      const label = d.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        month: 'short',
        year: '2-digit',
      });
      const prev = byMonth.get(sortKey) ?? { label, sortKey, foodServings: 0, goodsUnits: 0 };
      if (kind === 'FOOD') prev.foodServings += qty;
      else prev.goodsUnits += qty;
      byMonth.set(sortKey, prev);
    };
    state.foodDonations.forEach((f) => addPoint(f.createdAt, 'FOOD', f.totalQuantity));
    state.goodsDonations.forEach((g) => addPoint(g.createdAt, 'GOODS', g.totalQuantity));
    const sorted = Array.from(byMonth.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    if (sorted.length === 0) {
      return [{ label: 'Current', foodServings: 0, goodsUnits: 0 }];
    }
    return sorted.map(({ label, foodServings, goodsUnits }) => ({
      label,
      foodServings,
      goodsUnits,
    }));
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

  const handleExportCsv = () => {
    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows: string[][] = [
      ['Metric / Section', 'Value / Category', 'Details'],
      ['Food Distributed (Confirmed)', String(totalFoodDistributed), 'Servings distributed across trusts'],
      ['Goods Distributed (Confirmed)', String(totalGoodsDistributed), 'Units distributed across trusts'],
      ['Donor-Reported Money (INR)', String(totalReportedMoney), `${state.moneyDonations.length} records`],
      ['NGO-Confirmed Money (INR)', String(totalConfirmedMoney), `Disputed INR: ${totalDisputedMoney}`],
      ['Total Verified Organisations', String(state.organisations.filter((o) => o.verificationStatus === 'APPROVED').length), 'Active verified Trusts & Providers'],
      [],
      ['Donation Trend Period', 'Food Servings', 'Goods Units'],
      ...trendData.map((d) => [d.label, String(d.foodServings), String(d.goodsUnits)]),
    ];
    const csvContent = rows.map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pagirvu-monitoring-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'Summary CSV Exported',
      description: 'Downloaded live Pagirvu monitoring summary report.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div>
          <h2 className="text-[16px] font-semibold text-[#182329]">
            Platform Monitoring Summary
          </h2>
          <p className="mt-0.5 text-[13px] text-[#64716D]">
            Summarizes confirmed Food and Goods handover receipts alongside donor-reported and NGO-confirmed external money records.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8DFDA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#182329] hover:bg-[#F7F8F6] transition-colors"
        >
          <Download className="h-4 w-4 text-[#64716D]" />
          Export Summary CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">Food Distributed (Confirmed)</p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#126B43]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#126B43] tabular-nums">
            {totalFoodDistributed} units
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">Goods Distributed (Confirmed)</p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#D97706] tabular-nums">
            {totalGoodsDistributed} units
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">Donor-Reported Money (All)</p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#94600A]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#94600A] tabular-nums">
            {formatCurrency(totalReportedMoney)}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">NGO-Confirmed Money (Verified)</p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#285D99]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#285D99] tabular-nums">
            {formatCurrency(totalConfirmedMoney)}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#B83D35]">
            Disputed: {formatCurrency(totalDisputedMoney)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h3 className="mb-3 text-[15px] font-semibold text-[#182329]">
            Donation Volume Trends
          </h3>
          <DonationTrendsChart data={trendData} />
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h3 className="mb-3 text-[15px] font-semibold text-[#182329]">
            Direct Money: Donor-Reported vs. NGO-Confirmed
          </h3>
          <MoneyComparisonChart data={moneyChartData} />
        </div>
      </div>

      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <h3 className="mb-3 text-[15px] font-semibold text-[#182329]">
          Organisation Verification &amp; Status Breakdown
        </h3>
        <OrganisationStatusChart data={orgChartData} />
      </div>
    </div>
  );
};
