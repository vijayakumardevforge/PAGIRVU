import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Lock,
  Package,
  Settings,
  ShieldCheck,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import {
  MultiCategoryTrendChart,
  MultiCategoryTrendDatum,
} from '../../components/charts/DashboardCharts';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { OrgDetailModal } from '../../components/dialogs/OrgDetailModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Organisation } from '../../types';
import { formatDate, formatDateTime, formatEnumLabel } from '../../utils/format';

type TimeWindow = '7D' | '30D' | 'ALL';

function getActivityIcon(targetType: string) {
  const upper = targetType.toUpperCase();
  if (upper.includes('FOOD')) {
    return {
      Icon: UtensilsCrossed,
      box: 'bg-[#DFF2E3] text-[#176B3C]',
    };
  }
  if (upper.includes('GOODS')) {
    return {
      Icon: Package,
      box: 'bg-[#FFF0D2] text-[#94600A]',
    };
  }
  if (upper.includes('MONEY')) {
    return {
      Icon: IndianRupee,
      box: 'bg-[#E3EFFB] text-[#285D99]',
    };
  }
  return {
    Icon: Building2,
    box: 'bg-[#F1F5F3] text-[#182329]',
  };
}

export const ManagerDashboard: React.FC = () => {
  const { state, currentUser } = useDemoApp();
  const { tr } = useLanguage();
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('30D');
  const [inspectOrg, setInspectOrg] = useState<Organisation | null>(null);

  const totalOrgs = state.organisations.length;
  const approvedOrgs = state.organisations.filter(
    (o) => o.verificationStatus === 'APPROVED',
  ).length;
  const pendingOrgs = state.organisations.filter((o) => o.verificationStatus === 'PENDING');
  const submittedPendingOrgs = pendingOrgs.filter((o) => Boolean(o.submittedForReviewAt));
  const suspendedOrgs = state.organisations.filter(
    (o) => o.organisationStatus === 'SUSPENDED',
  ).length;

  // Build real multi-series trend buckets from actual prototype state + timeframe filter
  const trendData = useMemo<MultiCategoryTrendDatum[]>(() => {
    const windowDays = timeWindow === '7D' ? 7 : timeWindow === '30D' ? 30 : 45;
    const bucketCount = timeWindow === '7D' ? 7 : 6;
    const stepDays = Math.max(1, Math.floor(windowDays / bucketCount));

    // Anchor end date to latest record or today so mock Nov/Dec data renders richly
    const allDates = [
      ...state.foodDonations.map((f) => new Date(f.createdAt).getTime()),
      ...state.goodsDonations.map((g) => new Date(g.createdAt).getTime()),
      ...state.moneyDonations.map((m) => new Date(m.createdAt).getTime()),
    ].filter((t) => !Number.isNaN(t));

    const maxTs = Math.max(Date.now(), ...(allDates.length ? allDates : [Date.now()]));
    const endDate = new Date(maxTs);
    endDate.setHours(23, 59, 59, 999);

    const buckets: MultiCategoryTrendDatum[] = [];
    for (let i = bucketCount - 1; i >= 0; i--) {
      const bucketEnd = new Date(endDate.getTime() - i * stepDays * 86400000);
      const bucketStart = new Date(bucketEnd.getTime() - stepDays * 86400000);

      const inRange = (iso: string) => {
        const t = new Date(iso).getTime();
        if (Number.isNaN(t)) return false;
        if (timeWindow === 'ALL' && i === bucketCount - 1) {
          return t <= bucketEnd.getTime();
        }
        return t > bucketStart.getTime() && t <= bucketEnd.getTime();
      };

      const label = bucketEnd.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });

      buckets.push({
        label,
        food: state.foodDonations.filter((f) => inRange(f.createdAt)).length,
        goods: state.goodsDonations.filter((g) => inRange(g.createdAt)).length,
        money: state.moneyDonations.filter((m) => inRange(m.createdAt)).length,
      });
    }
    return buckets;
  }, [state.foodDonations, state.goodsDonations, state.moneyDonations, timeWindow]);

  const fullName = currentUser?.fullName ?? 'Platform Manager';

  return (
    <div className="space-y-6">
      {/* Welcome Header Row + Global Timeframe Selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#182329]">
            {tr(`Welcome back, ${fullName}`, `நல்வரவு, ${fullName}`)}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#64716D]">
            {tr(
              "Here's an overview of organisations, donations, and platform activity.",
              'நிறுவனங்கள், நன்கொடைகள் மற்றும் தள செயல்பாடுகளின் மொத்த சுருக்கம்.',
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E9E6] bg-white px-3 py-1.5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <Calendar className="h-4 w-4 text-[#64716D]" />
            <select
              aria-label="Dashboard timeframe"
              value={timeWindow}
              onChange={(e) => setTimeWindow(e.target.value as TimeWindow)}
              className="bg-transparent text-[13px] font-medium text-[#182329] focus:outline-none"
            >
              <option value="7D">{tr('Last 7 Days', 'கடந்த 7 நாட்கள்')}</option>
              <option value="30D">{tr('Last 30 Days', 'கடந்த 30 நாட்கள்')}</option>
              <option value="ALL">{tr('All Time', 'முழுக் காலம்')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Row of 4 Organisation KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={tr('Organisations', 'நிறுவனங்கள்')}
          value={totalOrgs}
          subtitle={tr('Providers & NGOs', 'Providers & NGOs')}
          icon={Building2}
          tone="forest"
          to="/manager/organisations"
        />
        <StatCard
          title={tr('Approved', 'அனுமதிக்கப்பட்டவை')}
          value={approvedOrgs}
          subtitle={tr('Verified & Active', 'Verified & Active')}
          icon={CheckCircle2}
          tone="forest"
          to="/manager/organisations"
        />
        <StatCard
          title={tr('Pending Review', 'நிலுவை ஆய்வு')}
          value={pendingOrgs.length}
          subtitle={tr(
            `${submittedPendingOrgs.length} submitted for review`,
            `${submittedPendingOrgs.length} ஆய்வுக்கு வந்தது`,
          )}
          icon={Clock}
          tone="amber"
          to="/manager/organisations"
        />
        <StatCard
          title={tr('Suspended', 'நிறுத்தப்பட்டவை')}
          value={suspendedOrgs}
          subtitle={tr('Restricted Organisations', 'முடக்கப்பட்டவை')}
          icon={Ban}
          tone="rose"
          to="/manager/organisations"
        />
      </div>

      {/* Middle Row: Donation Trend (Left) + Recent Activity (Right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="xl:col-span-7 flex flex-col rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DFF2E3] text-[#176B3C]">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-[16px] font-semibold text-[#182329]">
                  {tr('Donation Trend', 'நன்கொடைப் போக்கு')}
                </h2>
                <p className="text-[12px] text-[#64716D]">
                  {tr(
                    'Food, Goods, and external Money records recorded over time',
                    'உணவு, பொருட்கள் மற்றும் நேரடி பணப் பதிவுகளின் போக்கு',
                  )}
                </p>
              </div>
            </div>
            <Link
              to="/manager/donations"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#126B43] hover:text-[#0E5837]"
            >
              {tr('Overview', 'மேலோட்டம்')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1">
            <MultiCategoryTrendChart data={trendData} height={245} />
          </div>
        </section>

        <section className="xl:col-span-5 flex flex-col rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F5F3] text-[#182329]">
                <ClipboardList className="h-4 w-4" />
              </div>
              <h2 className="text-[16px] font-semibold text-[#182329]">
                {tr('Recent Activity', 'சமீபத்திய செயல்பாடுகள்')}
              </h2>
            </div>
            <Link
              to="/manager/audit-logs"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#126B43] hover:text-[#0E5837]"
            >
              {tr('View All', 'அனைத்தும் பார்க்க')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#F1F5F3] flex-1">
            {state.auditRecords.slice(0, 5).map((rec) => {
              const { Icon, box } = getActivityIcon(rec.targetType);
              const badgeKey =
                rec.actionType.includes('REJECT') || rec.actionType.includes('DISPUTE')
                  ? 'REJECTED'
                  : rec.actionType.includes('APPROV') ||
                      rec.actionType.includes('CONFIRM') ||
                      rec.actionType.includes('ACCEPT')
                    ? 'APPROVED'
                    : rec.actionType.includes('HANDOVER') || rec.actionType.includes('RECEIPT')
                      ? 'HANDED_OVER'
                      : 'PENDING';

              return (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${box}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#182329] truncate">
                        {rec.actorName}
                      </div>
                      <div className="text-[12px] text-[#64716D] line-clamp-1">{rec.summary}</div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={badgeKey} label={formatEnumLabel(rec.actionType)} />
                    <span className="text-[11px] text-[#7E8985]">
                      {formatDateTime(rec.actionTime)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Row: Pending Organisation Reviews Table + Quick Actions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="xl:col-span-7 flex flex-col rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E9E6] px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold text-[#182329]">
                {tr('Pending Organisation Reviews', 'நிலுவையிலுள்ள நிறுவன ஆய்வுகள்')} ({submittedPendingOrgs.length})
              </h2>
              <span
                title="Manager cannot view or verify private organisation documents directly (Admin-only)."
                className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F3] px-2 py-0.5 text-[11px] font-medium text-[#64716D]"
              >
                <Lock className="h-3 w-3" />
                {tr('Status Oversight', 'Status கண்காணிப்பு')}
              </span>
            </div>
            <Link
              to="/manager/organisations"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#126B43] hover:text-[#0E5837]"
            >
              {tr('View All', 'அனைத்தும்')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {submittedPendingOrgs.length === 0 ? (
            <div className="p-6 text-[13px] text-[#64716D]">
              {tr(
                `All submitted organisations have been processed by Admin. (${pendingOrgs.length - submittedPendingOrgs.length} draft registration awaiting document upload.)`,
                `சமர்ப்பிக்கப்பட்ட அனைத்து நிறுவனங்களும் Admin-ஆல் ஆய்வு செய்யப்பட்டுவிட்டன. (${pendingOrgs.length - submittedPendingOrgs.length} வரைவு ஆவணத்திற்காக உள்ளது.)`,
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="pg-table-head">
                  <tr>
                    <th className="pl-5 pr-3 py-3 font-semibold">{tr('Organisation', 'நிறுவனம்')}</th>
                    <th className="px-3 py-3 font-semibold">{tr('Type', 'வகை')}</th>
                    <th className="px-3 py-3 font-semibold">{tr('Submitted On', 'சமர்ப்பித்த தேதி')}</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="pl-3 pr-5 py-3 text-right font-semibold">{tr('Action', 'செயல்')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F3]">
                  {submittedPendingOrgs.slice(0, 5).map((org) => (
                    <tr key={org.id} className="hover:bg-[#F7F8F6]/70">
                      <td className="pl-5 pr-3 py-3 font-semibold text-[#182329] max-w-[165px] leading-snug">
                        {org.name}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                            org.organisationType === 'NGO'
                              ? 'bg-[#E3EFFB] text-[#285D99] border-[#C8DFF5]'
                              : 'bg-[#DFF2E3] text-[#176B3C] border-[#C6E6CC]'
                          }`}
                        >
                          {org.organisationType === 'PROVIDER' ? 'Provider' : 'NGO'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[12px] text-[#64716D] whitespace-nowrap">
                        {formatDate(org.submittedForReviewAt)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <StatusBadge status={org.verificationStatus} />
                      </td>
                      <td className="pl-3 pr-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to="/manager/organisations"
                            className="rounded-md bg-[#126B43] px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-[#0E5837]"
                          >
                            {tr('Track', 'கண்காணி')}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setInspectOrg(org)}
                            className="rounded-md border border-[#D8DFDA] bg-white px-2.5 py-1 text-[12px] font-medium text-[#182329] hover:bg-[#F7F8F6]"
                          >
                            {tr('Details', 'விவரம்')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-5 rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#182329] mb-4">
              {tr('Quick Actions', 'விரைவு செயல்கள்')}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/manager/admins"
                className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#DCEADF] bg-[#EFF7F1] p-4 text-center hover:border-[#BBDAC2] transition-colors"
              >
                <ShieldCheck className="h-5 w-5 text-[#176B3C]" />
                <span className="text-[13px] font-semibold text-[#182329]">
                  {tr('Manage Admins', 'Admin மேலாண்மை')}
                </span>
              </Link>

              <Link
                to="/manager/organisations"
                className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#D7E6F5] bg-[#EFF5FC] p-4 text-center hover:border-[#B4D0EE] transition-colors"
              >
                <Building2 className="h-5 w-5 text-[#285D99]" />
                <span className="text-[13px] font-semibold text-[#182329]">
                  {tr('Organisations', 'நிறுவனங்கள்')}
                </span>
              </Link>

              <Link
                to="/manager/reports"
                className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#F5E4BE] bg-[#FFF8EB] p-4 text-center hover:border-[#EAD092] transition-colors"
              >
                <BarChart3 className="h-5 w-5 text-[#94600A]" />
                <span className="text-[13px] font-semibold text-[#182329]">
                  {tr('View Reports', 'அறிக்கைகள் பார்க்க')}
                </span>
              </Link>

              <Link
                to="/manager/settings"
                className="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-4 text-center hover:border-[#CBD3CE] transition-colors"
              >
                <Settings className="h-5 w-5 text-[#182329]" />
                <span className="text-[13px] font-semibold text-[#182329]">
                  {tr('Platform Settings', 'தள அமைப்புகள்')}
                </span>
              </Link>
            </div>
          </div>

          <p className="mt-4 border-t border-[#F1F5F3] pt-3 text-[11px] text-[#64716D]">
            {tr(
              'Privacy policy: Private verification documents are restricted to Admin reviewers and the owning organisation.',
              'தனியுரிமைக் கொள்கை: Verification ஆவணங்கள் Admin மற்றும் உரிமையாளர் நிறுவனத்திற்கு மட்டுமே தெரியும்.',
            )}
          </p>
        </section>
      </div>

      {/* OrgDetailModal with strict allowDocumentView={false} */}
      <OrgDetailModal
        organisation={inspectOrg}
        documents={[]}
        allowDocumentView={false}
        onClose={() => setInspectOrg(null)}
      />
    </div>
  );
};
