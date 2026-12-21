import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency, formatDate, formatGoodsCategoryLabel, getEffectiveFoodStatus } from '../../utils/format';

export const ManagerDonationsOverviewPage: React.FC = () => {
  const { state } = useDemoApp();
  const { tr, language } = useLanguage();
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState<'ALL' | 'FOOD' | 'GOODS' | 'MONEY'>(
    (searchParams.get('cat') as 'ALL' | 'FOOD' | 'GOODS' | 'MONEY') || 'ALL',
  );
  const [dateFilter, setDateFilter] = useState('');

  const getOrgName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  const catLabels: Record<'ALL' | 'FOOD' | 'GOODS' | 'MONEY', string> = {
    ALL: tr('All Categories', 'அனைத்தும்'),
    FOOD: tr('Food', 'உணவு'),
    GOODS: tr('Goods', 'பொருட்கள்'),
    MONEY: tr('Money', 'பணம்'),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Platform Donation Overview', 'தள நன்கொடை மேலோட்டம்')}
        description={tr(
          'Read-only platform summary of Food, Goods, and external Money contribution records.',
          'உணவு, பொருட்கள் மற்றும் பண உதவிப் பதிவுகளின் முழுச் சுருக்கம்.',
        )}
      />

      <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'FOOD', 'GOODS', 'MONEY'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                category === cat
                  ? 'bg-[#126B43] text-white'
                  : 'border border-[#E5E9E6] bg-[#F7F8F6] text-[#46524E] hover:bg-[#F1F5F3]'
              }`}
            >
              {catLabels[cat]}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs">
          <label htmlFor="mgr-date-filter" className="text-[#64716D]">
            {tr('Filter Date:', 'தேதி:')}{' '}
          </label>
          <input
            id="mgr-date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-[#D8DFDA] px-2.5 py-1.5 text-xs"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs font-medium text-forest-800 hover:underline"
            >
              {tr('Clear', 'அழி')}
            </button>
          )}
        </div>
      </div>

      {(category === 'ALL' || category === 'FOOD') && (
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h2 className="mb-3 text-base font-semibold text-navy-900">
            {tr('Food Donations', 'உணவு நன்கொடைகள்')}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E9E6] text-xs font-semibold uppercase text-[#64716D]">
                  <th className="py-2 pr-4">{tr('Listing', 'உணவுப் பெயர்')}</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">{tr('Type', 'வகை')}</th>
                  <th className="py-2 pr-4">{tr('Quantity', 'அளவு')}</th>
                  <th className="py-2 pr-4">{tr('Available Date', 'கிடைக்கும் தேதி')}</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {state.foodDonations
                  .filter((f) => !dateFilter || f.availabilityDate === dateFilter)
                  .map((f) => (
                    <tr key={f.id}>
                      <td className="py-3 pr-4 font-medium text-navy-900">{f.foodName}</td>
                      <td className="py-3 pr-4 text-xs text-[#64716D]">
                        {getOrgName(f.providerOrganisationId)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={f.foodType} />
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {f.totalQuantity} {f.quantityUnit}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#64716D]">
                        {formatDate(f.availabilityDate)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={getEffectiveFoodStatus(f, state.foodDonationRequests)} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(category === 'ALL' || category === 'GOODS') && (
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h2 className="mb-3 text-base font-semibold text-navy-900">
            {tr('Goods & Gifts Donations', 'பொருட்கள் & அத்தியாவசிய நன்கொடைகள்')}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E9E6] text-xs font-semibold uppercase text-[#64716D]">
                  <th className="py-2 pr-4">{tr('Item', 'பொருள்')}</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">{tr('Category', 'வகை')}</th>
                  <th className="py-2 pr-4">{tr('Quantity', 'அளவு')}</th>
                  <th className="py-2 pr-4">{tr('Available Date', 'கிடைக்கும் தேதி')}</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {state.goodsDonations
                  .filter((g) => !dateFilter || g.availabilityDate === dateFilter)
                  .map((g) => (
                    <tr key={g.id}>
                      <td className="py-3 pr-4 font-medium text-navy-900">{g.itemName}</td>
                      <td className="py-3 pr-4 text-xs text-[#64716D]">
                        {getOrgName(g.providerOrganisationId)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#64716D]">
                        {formatGoodsCategoryLabel(g.category, language)}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {g.totalQuantity} {g.quantityUnit}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#64716D]">
                        {formatDate(g.availabilityDate)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={g.status} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(category === 'ALL' || category === 'MONEY') && (
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h2 className="mb-3 text-[16px] font-semibold text-[#182329]">
            {tr('External Direct Money Contribution Records', 'நேரடி பண நன்கொடைப் பதிவுகள்')}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="pg-table-head">
                <tr>
                  <th className="py-2.5 pl-3 pr-4">Donor</th>
                  <th className="py-2.5 pr-4">NGO</th>
                  <th className="py-2.5 pr-4">{tr('Reported', 'அறிவித்த தொகை')}</th>
                  <th className="py-2.5 pr-4">{tr('Confirmed', 'உறுதி செய்த தொகை')}</th>
                  <th className="py-2.5 pr-4">{tr('Date', 'தேதி')}</th>
                  <th className="py-2.5 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {state.moneyDonations
                  .filter((m) => !dateFilter || m.contributionDate === dateFilter)
                  .map((m) => (
                    <tr key={m.id} className="hover:bg-[#F7F8F6]/70">
                      <td className="py-3 pl-3 pr-4 text-[13px] font-medium text-[#182329]">
                        {getOrgName(m.donorOrganisationId)}
                      </td>
                      <td className="py-3 pr-4 text-[12px] text-[#64716D]">
                        {getOrgName(m.ngoOrganisationId)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-[#182329] tabular-nums">
                        {formatCurrency(m.reportedAmount)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-[#285D99] tabular-nums">
                        {formatCurrency(m.confirmedAmount)}
                      </td>
                      <td className="py-3 pr-4 text-[12px] text-[#64716D]">
                        {formatDate(m.contributionDate)}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={m.confirmationStatus} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
