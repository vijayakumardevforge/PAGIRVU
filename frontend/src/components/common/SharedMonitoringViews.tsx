import React, { useMemo, useState } from 'react';
import { Building2, Download, Mail, MessageSquare, Search } from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { usePagination } from '../../hooks/usePagination';
import { formatCurrency, formatDateTime, formatEnumLabel, getRoleLabel } from '../../utils/format';
import { Pagination } from '../common/Pagination';
import { StatusBadge } from '../common/StatusBadge';
import {
  DonationTrendsChart,
  MoneyComparisonChart,
  OrganisationStatusChart,
} from '../charts/DashboardCharts';

export const SharedAuditLogsView: React.FC<{ title?: string }> = ({
  title,
}) => {
  const { state } = useDemoApp();
  const { tr, language } = useLanguage();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const resolvedTitle = title ?? tr('Platform Audit Logs', 'தளத்தின் Audit பதிவுகள்');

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
          <h2 className="text-base font-semibold text-navy-900">{resolvedTitle}</h2>
          <p className="text-xs text-[#64716D]">
            {tr(
              'Immutable action log capturing actor, target, action, and timestamp (no passwords or secrets stored).',
              'செயல்பாடு, பயனர் மற்றும் நேரத்தைப் பதிவு செய்யும் மாற்ற முடியாத Audit பதிவு (Password எதுவும் சேமிக்கப்படாது).',
            )}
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
              placeholder={tr('Search actor or action...', 'பெயர் அல்லது செயலைத் தேடுக...')}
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
            <option value="ALL">{tr('All Roles', 'அனைத்து Roles')}</option>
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
              <th className="py-2.5 pr-4">{tr('Timestamp', 'நேரம்')}</th>
              <th className="py-2.5 pr-4">{tr('Actor', 'பயனர்')}</th>
              <th className="py-2.5 pr-4">Role</th>
              <th className="py-2.5 pr-4">{tr('Action', 'செயல்')}</th>
              <th className="py-2.5">{tr('Summary', 'சுருக்கம்')}</th>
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
                  {rec.actorRole === 'SYSTEM' ? 'System' : getRoleLabel(rec.actorRole, language)}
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
  const { tr } = useLanguage();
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
        name: tr('Approved & Active', 'அனுமதிக்கப்பட்ட & Active'),
        value: state.organisations.filter(
          (o) => o.verificationStatus === 'APPROVED' && o.organisationStatus === 'ACTIVE',
        ).length,
      },
      {
        name: tr('Pending Review', 'நிலுவையில் உள்ளவை'),
        value: state.organisations.filter((o) => o.verificationStatus === 'PENDING').length,
      },
      {
        name: tr('Rejected', 'நிராகரிக்கப்பட்டவை'),
        value: state.organisations.filter((o) => o.verificationStatus === 'REJECTED').length,
      },
      {
        name: tr('Suspended / Inactive', 'நிறுத்தப்பட்டவை'),
        value: state.organisations.filter((o) => o.organisationStatus !== 'ACTIVE').length,
      },
    ].filter((x) => x.value > 0);
  }, [state.organisations, tr]);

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
      title: tr('Summary CSV Exported', 'CSV அறிக்கை பதிவிறக்கம் செய்யப்பட்டது'),
      description: tr(
        'Downloaded live Pagirvu monitoring summary report.',
        'Pagirvu கண்காணிப்பு சுருக்க அறிக்கை பதிவிறக்கப்பட்டது.',
      ),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div>
          <h2 className="text-[16px] font-semibold text-[#182329]">
            {tr('Platform Monitoring Summary', 'தள கண்காணிப்பு சுருக்கம்')}
          </h2>
          <p className="mt-0.5 text-[13px] text-[#64716D]">
            {tr(
              'Summarizes confirmed Food and Goods handover receipts alongside donor-reported and NGO-confirmed external money records.',
              'உறுதி செய்யப்பட்ட உணவு, பொருள் ஒப்படைப்புகள் மற்றும் Donor-NGO நேரடி பணப் பதிவுகளின் சுருக்கம்.',
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8DFDA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#182329] hover:bg-[#F7F8F6] transition-colors"
        >
          <Download className="h-4 w-4 text-[#64716D]" />
          {tr('Export Summary CSV', 'CSV அறிக்கை பதிவிறக்கு')}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">
              {tr('Food Distributed (Confirmed)', 'விநியோகிக்கப்பட்ட உணவு')}
            </p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#126B43]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#126B43] tabular-nums">
            {totalFoodDistributed} {tr('units', 'பரிமாறல்கள்')}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">
              {tr('Goods Distributed (Confirmed)', 'விநியோகிக்கப்பட்ட பொருட்கள்')}
            </p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#D97706] tabular-nums">
            {totalGoodsDistributed} {tr('units', 'எண்ணிக்கை')}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">
              {tr('Donor-Reported Money (All)', 'Donor அறிவித்த பணம் (மொத்தம்)')}
            </p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#94600A]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#94600A] tabular-nums">
            {formatCurrency(totalReportedMoney)}
          </p>
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[#64716D]">
              {tr('NGO-Confirmed Money (Verified)', 'NGO உறுதி செய்த பணம்')}
            </p>
            <span className="h-2.5 w-2.5 rounded-full bg-[#285D99]" />
          </div>
          <p className="mt-1.5 text-[24px] font-bold tracking-tight text-[#285D99] tabular-nums">
            {formatCurrency(totalConfirmedMoney)}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#B83D35]">
            {tr('Disputed', 'சர்ச்சைக்குரியது')}: {formatCurrency(totalDisputedMoney)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h3 className="mb-3 text-[15px] font-semibold text-[#182329]">
            {tr('Donation Volume Trends', 'நன்கொடை அளவு போக்கு')}
          </h3>
          <DonationTrendsChart data={trendData} />
        </div>
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h3 className="mb-3 text-[15px] font-semibold text-[#182329]">
            {tr('Direct Money: Donor-Reported vs. NGO-Confirmed', 'நேரடி பணம்: Donor vs NGO உறுதி')}
          </h3>
          <MoneyComparisonChart data={moneyChartData} />
        </div>
      </div>

      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <h3 className="mb-3 text-[15px] font-semibold text-[#182329]">
          {tr('Organisation Verification & Status Breakdown', 'நிறுவன Verification & Status விவரம்')}
        </h3>
        <OrganisationStatusChart data={orgChartData} />
      </div>
    </div>
  );
};

export const SharedInquiriesView: React.FC = () => {
  const { state } = useDemoApp();
  const { tr } = useLanguage();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.contactSubmissions.filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.organisationName.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [state.contactSubmissions, search]);

  const { page, setPage, totalPages, totalItems, paginatedItems } = usePagination(filtered, 8);

  return (
    <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-navy-900">
            {tr('Submitted Contact Inquiries', 'பெறப்பட்ட தொடர்பு விசாரணைகள்')} ({totalItems})
          </h2>
          <p className="text-xs text-[#64716D]">
            {tr(
              'Messages sent via the public Contact & Support form, ordered newest first.',
              'பொது தொடர்பு படிவம் மூலம் அனுப்பப்பட்ட செய்திகள் (புதியவை முதலில்).',
            )}
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7E8985]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={tr(
              'Search name, email, subject...',
              'பெயர், Email, தலைப்பு தேடுக...',
            )}
            className="w-full rounded-lg border border-[#D8DFDA] bg-white py-1.5 pl-8 pr-3 text-sm focus:border-forest-700 focus:outline-none sm:w-64"
          />
        </div>
      </div>

      {paginatedItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D8DFDA] bg-[#F7F8F6] px-6 py-10 text-center">
          <MessageSquare className="mx-auto h-7 w-7 text-[#7E8985]" />
          <p className="mt-2 text-sm font-medium text-[#182329]">
            {search.trim()
              ? tr('No matching inquiries found', 'பொருந்தும் விசாரணைகள் இல்லை')
              : tr('No contact inquiries yet', 'இதுவரை தொடர்பு விசாரணைகள் எதுவும் இல்லை')}
          </p>
          <p className="mt-1 text-xs text-[#64716D]">
            {search.trim()
              ? tr('Try clearing or changing your search keyword.', 'தேடல் சொல்லை மாற்றி முயற்சிக்கவும்.')
              : tr(
                  'Submissions from the public Contact page will appear here immediately.',
                  'பொது Contact பக்கத்தில் அனுப்பப்படும் செய்திகள் இங்கே உடனடியாகத் தோன்றும்.',
                )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedItems.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-[#E5E9E6] bg-[#FCFDFC] p-4 transition-colors hover:border-[#D0DAD4]"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-[#182329]">{item.subject}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64716D]">
                    <span className="font-medium text-[#2E3A36]">{item.name}</span>
                    <a
                      href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#126B43] hover:underline"
                    >
                      <Mail className="h-3 w-3" />
                      {item.email}
                    </a>
                    {item.organisationName && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#EEF3EF] px-2 py-0.5 text-[11px] font-medium text-[#1F4A37]">
                        <Building2 className="h-3 w-3" />
                        {item.organisationName}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                  <span className="text-[11px] text-[#64716D]">
                    {formatDateTime(item.submittedAt)}
                  </span>
                  <a
                    href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#126B43] hover:bg-[#F2FAF5]"
                  >
                    <Mail className="h-3 w-3" />
                    {tr('Reply via Email', 'Email மூலம் பதில் அனுப்பு')}
                  </a>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line rounded-lg border border-[#EEF2EE] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#36423E]">
                {item.message}
              </p>
            </article>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} />
    </div>
  );
};
