import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { formatCurrency, formatDate } from '../../utils/format';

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

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'FOOD', 'GOODS', 'MONEY'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                category === cat
                  ? 'bg-forest-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs">
          <label htmlFor="mgr-date-filter" className="text-slate-500">
            Filter Date:
          </label>
          <input
            id="mgr-date-filter"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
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
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-semibold text-navy-900">Food Donations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-4">Listing</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4">Available Date</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.foodDonations
                  .filter((f) => !dateFilter || f.availabilityDate === dateFilter)
                  .map((f) => (
                    <tr key={f.id}>
                      <td className="py-3 pr-4 font-medium text-navy-900">{f.foodName}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {getOrgName(f.providerOrganisationId)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={f.foodType} />
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {f.totalQuantity} {f.quantityUnit}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
                        {formatDate(f.availabilityDate)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={f.status} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(category === 'ALL' || category === 'GOODS') && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-semibold text-navy-900">Goods &amp; Gifts Donations</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-4">Item</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Quantity</th>
                  <th className="py-2 pr-4">Available Date</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.goodsDonations
                  .filter((g) => !dateFilter || g.availabilityDate === dateFilter)
                  .map((g) => (
                    <tr key={g.id}>
                      <td className="py-3 pr-4 font-medium text-navy-900">{g.itemName}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {getOrgName(g.providerOrganisationId)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{g.category}</td>
                      <td className="py-3 pr-4 text-xs font-medium">
                        {g.totalQuantity} {g.quantityUnit}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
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
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-semibold text-navy-900">
            External Direct Money Contribution Records
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-4">Donor</th>
                  <th className="py-2 pr-4">NGO</th>
                  <th className="py-2 pr-4">Reported</th>
                  <th className="py-2 pr-4">Confirmed</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.moneyDonations
                  .filter((m) => !dateFilter || m.contributionDate === dateFilter)
                  .map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-4 text-xs font-medium text-navy-900">
                        {getOrgName(m.donorOrganisationId)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {getOrgName(m.ngoOrganisationId)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-navy-900">
                        {formatCurrency(m.reportedAmount)}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-emerald-700">
                        {formatCurrency(m.confirmedAmount)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
                        {formatDate(m.contributionDate)}
                      </td>
                      <td className="py-3">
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
