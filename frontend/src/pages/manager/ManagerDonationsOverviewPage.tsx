import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { formatCurrency, formatDate, getEffectiveFoodStatus } from '../../utils/format';

export const ManagerDonationsOverviewPage: React.FC = () => {
  const { state } = useDemoApp();
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState<'ALL' | 'FOOD' | 'GOODS' | 'MONEY'>(
    (searchParams.get('cat') as 'ALL' | 'FOOD' | 'GOODS' | 'MONEY') || 'ALL',
  );
  const [dateFilter, setDateFilter] = useState('');

  const getOrgName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Donation Overview"
        description="Read-only platform summary of Food, Goods, and external Money contribution records."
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
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs">
          <label htmlFor="mgr-date-filter" className="text-[#64716D]">
            Filter Date:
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
              Clear
            </button>
          )}
        </div>
      </div>

      {(category === 'ALL' || category === 'FOOD') && (
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h2 className="mb-3 text-base font-semibold text-navy-900">Food Donations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E9E6] text-xs font-semibold uppercase text-[#64716D]">
                  <th className="py-2 pr-4">Listing</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4">Available Date</th>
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
          <h2 className="mb-3 text-base font-semibold text-navy-900">Goods &amp; Gifts Donations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E9E6] text-xs font-semibold uppercase text-[#64716D]">
                  <th className="py-2 pr-4">Item</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4">Available Date</th>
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
                      <td className="py-3 pr-4 text-xs text-[#64716D]">{g.category}</td>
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
            External Direct Money Contribution Records
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="pg-table-head">
                <tr>
                  <th className="py-2.5 pl-3 pr-4">Donor</th>
                  <th className="py-2.5 pr-4">NGO</th>
                  <th className="py-2.5 pr-4">Reported</th>
                  <th className="py-2.5 pr-4">Confirmed</th>
                  <th className="py-2.5 pr-4">Date</th>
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
