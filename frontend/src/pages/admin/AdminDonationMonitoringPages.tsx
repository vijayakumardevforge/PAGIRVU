import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  formatCurrency,
  formatDate,
  formatGoodsCategoryLabel,
  formatGoodsCondition,
  formatQuantityUnit,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
} from '../../utils/format';

export const AdminFoodMonitoringPage: React.FC = () => {
  const { state } = useDemoApp();
  const { tr, language } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const getOrg = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;

  const list = state.foodDonations.filter(
    (f) => statusFilter === 'ALL' || getEffectiveFoodStatus(f, state.foodDonationRequests) === statusFilter,
  );

  const filterLabels: Record<string, string> = {
    ALL: tr('ALL', 'அனைத்தும்'),
    AVAILABLE: tr('AVAILABLE', 'கிடைக்கிறது'),
    PARTIALLY_ALLOCATED: tr('PARTIALLY ALLOCATED', 'பகுதி ஒதுக்கீடு'),
    FULLY_ALLOCATED: tr('FULLY ALLOCATED', 'முழு ஒதுக்கீடு'),
    EXPIRED: tr('EXPIRED', 'காலாவதி'),
    CLOSED: tr('CLOSED', 'மூடப்பட்டது'),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Food Donation Monitoring', 'உணவு நன்கொடை கண்காணிப்பு')}
        description={tr(
          'Monitor Surplus and Planned food listings, NGO allocations, and batch handover status.',
          'Surplus மற்றும் Planned உணவுப் பட்டியல்கள், NGO ஒதுக்கீடுகள் மற்றும் தொகுப்பு ஒப்படைப்பு Status-ஐ கண்காணிக்கவும்.',
        )}
      />
      <div className="flex flex-wrap gap-2">
        {['ALL', 'AVAILABLE', 'PARTIALLY_ALLOCATED', 'FULLY_ALLOCATED', 'EXPIRED', 'CLOSED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              statusFilter === st
                ? 'bg-[#126B43] text-white'
                : 'border border-[#E5E9E6] bg-white text-[#46524E]'
            }`}
          >
            {filterLabels[st] ?? st.replace('_', ' ')}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">{tr('Food Offer', 'உணவு வழங்கல்')}</th>
                <th className="px-5 py-3">Provider</th>
                <th className="px-5 py-3">{tr('Type', 'வகை')}</th>
                <th className="px-5 py-3">{tr('Total / Remaining', 'மொத்தம் / மீதம்')}</th>
                <th className="px-5 py-3">{tr('Requests / Handovers', 'கோரிக்கைகள் / ஒப்படைப்புகள்')}</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {list.map((f) => {
                const rem = getFoodRemainingQuantity(f, state.foodDonationRequests);
                const reqs = state.foodDonationRequests.filter((r) => r.foodDonationId === f.id);
                const handovers = state.foodHandovers.filter((h) =>
                  reqs.some((r) => r.id === h.foodDonationRequestId),
                );
                return (
                  <tr key={f.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{f.foodName}</p>
                      <p className="text-xs text-[#64716D]">{f.location}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      {getOrg(f.providerOrganisationId)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={f.foodType} />
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium">
                      {f.totalQuantity} {formatQuantityUnit(f.quantityUnit, language)} ({rem}{' '}
                      {tr('left', 'மீதம்')})
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      {reqs.length} {tr('requests', 'கோரிக்கைகள்')} • {handovers.length}{' '}
                      {tr('handover batches', 'ஒப்படைப்பு தொகுப்புகள்')}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={getEffectiveFoodStatus(f, state.foodDonationRequests)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminGoodsMonitoringPage: React.FC = () => {
  const { state } = useDemoApp();
  const { tr, language } = useLanguage();
  const getOrg = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Goods Donation Monitoring', 'பொருட்கள் நன்கொடை கண்காணிப்பு')}
        description={tr(
          'Monitor essential goods listings, allocations, and condition confirmations.',
          'அத்தியாவசிய பொருட்கள் பட்டியல்கள், ஒதுக்கீடுகள் மற்றும் பொருள் நிலை உறுதிப்படுத்தல்களைக் கண்காணிக்கவும்.',
        )}
      />
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">{tr('Item', 'பொருள்')}</th>
                <th className="px-5 py-3">Provider</th>
                <th className="px-5 py-3">{tr('Category & Condition', 'பிரிவு & நிலை')}</th>
                <th className="px-5 py-3">{tr('Total / Remaining', 'மொத்தம் / மீதம்')}</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {state.goodsDonations.map((g) => {
                const rem = getGoodsRemainingQuantity(g, state.goodsDonationRequests);
                return (
                  <tr key={g.id}>
                    <td className="px-5 py-3.5 font-semibold text-navy-900">{g.itemName}</td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      {getOrg(g.providerOrganisationId)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      {formatGoodsCategoryLabel(g.category, language)} •{' '}
                      {formatGoodsCondition(g.condition, language)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium">
                      {g.totalQuantity} {formatQuantityUnit(g.quantityUnit, language)} ({rem}{' '}
                      {tr('left', 'மீதம்')})
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={g.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminMoneyMonitoringPage: React.FC = () => {
  const { state } = useDemoApp();
  const { tr } = useLanguage();
  const getOrg = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Money Contribution Records Monitoring', 'நிதி பங்களிப்பு பதிவுகள் கண்காணிப்பு')}
        description={tr(
          'Audit direct external money records. Pagirvu never processes or holds donated funds.',
          'நேரடி வெளிப்புற நிதி பதிவுகளை Audit செய்யவும். Pagirvu ஒருபோதும் நன்கொடை பணத்தை செயலாக்கவோ வைத்திருக்கவோ இல்லை.',
        )}
      />
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">{tr('Donor Provider', 'Donor / Provider')}</th>
                <th className="px-5 py-3">{tr('Recipient NGO', 'பெறும் NGO')}</th>
                <th className="px-5 py-3">{tr('Donor-Reported', 'Donor தெரிவித்தது')}</th>
                <th className="px-5 py-3">{tr('NGO-Confirmed', 'NGO உறுதிப்படுத்தியது')}</th>
                <th className="px-5 py-3">{tr('Date & Ref', 'தேதி & குறிப்பு')}</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {state.moneyDonations.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3.5 text-xs font-semibold text-navy-900">
                    {getOrg(m.donorOrganisationId)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#64716D]">
                    {getOrg(m.ngoOrganisationId)}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-navy-900">
                    {formatCurrency(m.reportedAmount)}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-emerald-700">
                    {formatCurrency(m.confirmedAmount)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#64716D]">
                    <p>{formatDate(m.contributionDate)}</p>
                    <p className="text-[11px]">{m.referenceNote}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={m.confirmationStatus} />
                    {m.ngoNote && (
                      <p className="mt-1 max-w-xs text-[11px] text-[#64716D]">{m.ngoNote}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
