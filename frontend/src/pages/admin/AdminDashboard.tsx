import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import {
  CategorySummaryBarChart,
  CategorySummaryDatum,
} from '../../components/charts/CategorySummaryBarChart';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDateTime, formatEnumLabel } from '../../utils/format';

export const AdminDashboard: React.FC = () => {
  const { state } = useDemoApp();
  const { tr } = useLanguage();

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
      { name: tr('Food', 'உணவு'), count: state.foodDonations.length, color: '#126B43' },
      { name: tr('Goods', 'பொருட்கள்'), count: state.goodsDonations.length, color: '#D97706' },
      { name: tr('Money', 'நிதி'), count: state.moneyDonations.length, color: '#285D99' },
    ],
    [state.foodDonations.length, state.goodsDonations.length, state.moneyDonations.length, tr],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#182329]">
            {tr('Admin Verification & Operations', 'Admin Verification & செயல்பாடுகள்')}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#64716D]">
            {tr(
              'Review submitted verification documents, oversee active Providers & NGOs, and monitor donation records.',
              'சமர்ப்பிக்கப்பட்ட Verification ஆவணங்களைச் சரிபார்க்கவும், செயல்பாட்டில் உள்ள Providers & NGO-க்களை மேற்பார்வையிட்டு நன்கொடை பதிவுகளைக் கண்காணிக்கவும்.',
            )}
          </p>
        </div>
        <Link to="/admin/verification" className="pg-btn-primary shrink-0">
          <FileCheck2 className="h-4 w-4" />
          {tr('Open Verification Queue', 'Verification வரிசையைத் திற')} ({submittedPending.length})
        </Link>
      </div>

      {/* 4 Focused KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={tr('Submitted for Review', 'ஆய்வு வரிசை')}
          value={submittedPending.length}
          subtitle={tr(
            `${draftPendingCount} draft org(s) not yet submitted`,
            `${draftPendingCount} வரைவு நிறுவனங்கள்`,
          )}
          icon={Clock}
          tone="amber"
          to="/admin/verification"
        />
        <StatCard
          title={tr('Approved Organisations', 'அங்கீகரிக்கப்பட்டவை')}
          value={approvedOrgs}
          subtitle={tr('Verified to participate', 'பங்கேற்கத் தகுதி')}
          icon={CheckCircle2}
          tone="forest"
          to="/admin/providers"
        />
        <StatCard
          title={tr('Total Registered Orgs', 'மொத்த நிறுவனங்கள்')}
          value={state.organisations.length}
          subtitle={tr(
            `${suspendedOrgs} currently suspended`,
            `${suspendedOrgs} இடைநிறுத்தப்பட்டவை`,
          )}
          icon={Building2}
          tone="navy"
          to="/admin/ngos"
        />
        <StatCard
          title={tr('Flags & Disputes', 'புகார் & சர்ச்சைகள்')}
          value={flaggedHandovers + disputedMoneyCount}
          subtitle={tr(
            `${flaggedHandovers} handover · ${disputedMoneyCount} money`,
            `${flaggedHandovers} ஒப்படைப்பு · ${disputedMoneyCount} நிதி`,
          )}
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
                {tr('Submitted Verification Queue', 'சமர்ப்பிக்கப்பட்ட Verification வரிசை')}
              </h2>
              <p className="text-[12px] text-[#64716D]">
                {tr(
                  'Organisations awaiting document review and approval decision',
                  'ஆவண சரிபார்ப்பு மற்றும் ஒப்புதல் முடிவுக்காக காத்திருக்கும் நிறுவனங்கள்',
                )}
              </p>
            </div>
            <Link
              to="/admin/verification"
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#126B43] hover:text-[#0E5837]"
            >
              {tr('Review All', 'அனைத்தையும் பார்')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {submittedPending.length === 0 ? (
            <div className="p-6">
              <div className="rounded-lg border border-[#C6E6CC] bg-[#DFF2E3]/60 px-4 py-3 text-[13px] font-medium text-[#176B3C]">
                {tr(
                  `All submitted organisations have been reviewed. (${draftPendingCount} draft registration still uploading documents.)`,
                  `சமர்ப்பிக்கப்பட்ட அனைத்து நிறுவனங்களும் சரிபார்க்கப்பட்டன. (${draftPendingCount} வரைவு பதிவு இன்னும் ஆவணங்களைப் பதிவேற்றுகிறது.)`,
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead className="pg-table-head">
                  <tr>
                    <th className="px-5 py-3 font-semibold">{tr('Organisation', 'நிறுவனம்')}</th>
                    <th className="px-5 py-3 font-semibold">{tr('Type & Docs', 'வகை & ஆவணங்கள்')}</th>
                    <th className="px-5 py-3 font-semibold">{tr('Submitted', 'சமர்ப்பித்த நேரம்')}</th>
                    <th className="px-5 py-3 text-right font-semibold">{tr('Action', 'செயல்')}</th>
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
                            {org.organisationType === 'NGO' ? 'Trust / NGO' : 'Provider'}
                          </div>
                          <div className="text-[11px] text-[#64716D]">
                            {docCount} {tr('document(s)', 'ஆவணம்(கள்)')}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-[12px] text-[#64716D] whitespace-nowrap">
                          {formatDateTime(org.submittedForReviewAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            to="/admin/verification"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0E5837]"
                          >
                            {tr('Inspect', 'பரிசோதி')}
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
                <h2 className="text-[15px] font-semibold text-[#182329]">
                  {tr('Monitoring Overview', 'கண்காணிப்பு சுருக்கம்')}
                </h2>
                <p className="text-[12px] text-[#64716D]">
                  {tr(
                    'Food, Goods, and external Money records',
                    'உணவு, பொருட்கள் மற்றும் நேரடி நிதி பதிவுகள்',
                  )}
                </p>
              </div>
              <Link
                to="/admin/reports"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                {tr('Reports →', 'அறிக்கைகள் →')}
              </Link>
            </div>
            <CategorySummaryBarChart data={summaryData} height={190} />
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E5E9E6] pt-3 text-center text-[12px]">
              <Link
                to="/admin/food-donations"
                className="rounded-lg bg-[#F7F8F6] px-2 py-1.5 hover:bg-[#EEF2EE]"
              >
                <span className="font-semibold text-[#126B43]">{state.foodDonations.length}</span>{' '}
                {tr('Food', 'உணவு')}
              </Link>
              <Link
                to="/admin/goods-donations"
                className="rounded-lg bg-[#F7F8F6] px-2 py-1.5 hover:bg-[#EEF2EE]"
              >
                <span className="font-semibold text-[#D97706]">{state.goodsDonations.length}</span>{' '}
                {tr('Goods', 'பொருட்கள்')}
              </Link>
              <Link
                to="/admin/money-records"
                className="rounded-lg bg-[#F7F8F6] px-2 py-1.5 hover:bg-[#EEF2EE]"
              >
                <span className="font-semibold text-[#285D99]">{state.moneyDonations.length}</span>{' '}
                {tr('Money', 'நிதி')}
              </Link>
            </div>
          </section>

          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#94600A]" />
                <h2 className="text-[15px] font-semibold text-[#182329]">
                  {tr('Recent Audit Activity', 'சமீபத்திய Audit செயல்பாடுகள்')}
                </h2>
              </div>
              <Link
                to="/admin/audit-history"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                {tr('Full History →', 'முழு வரலாறு →')}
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

          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#126B43]" />
                <h2 className="text-[15px] font-semibold text-[#182329]">
                  {tr('Contact Inquiries', 'தொடர்பு விசாரணைகள்')} ({state.contactSubmissions.length})
                </h2>
              </div>
              <Link
                to="/admin/inquiries"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                {tr('View All →', 'அனைத்தையும் பார் →')}
              </Link>
            </div>
            {state.contactSubmissions.length === 0 ? (
              <p className="text-[12px] text-[#64716D]">
                {tr('No contact inquiries submitted yet.', 'இதுவரை தொடர்பு விசாரணைகள் எதுவும் இல்லை.')}
              </p>
            ) : (
              <div className="divide-y divide-[#F1F5F3]">
                {state.contactSubmissions.slice(0, 3).map((inq) => (
                  <Link
                    key={inq.id}
                    to="/admin/inquiries"
                    className="block py-2.5 first:pt-0 last:pb-0 hover:opacity-85"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold text-[#182329]">
                        {inq.subject}
                      </span>
                      <span className="shrink-0 text-[11px] text-[#64716D]">
                        {formatDateTime(inq.submittedAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[#64716D]">
                      {inq.name} · {inq.email}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
