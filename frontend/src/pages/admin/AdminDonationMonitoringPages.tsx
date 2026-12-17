import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import {
  formatCurrency,
  formatDate,
  formatGoodsCondition,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
} from '../../utils/format';

export const AdminFoodMonitoringPage: React.FC = () => {
  const { state } = useDemoApp();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const getOrg = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;

  const list = state.foodDonations.filter(
    (f) => statusFilter === 'ALL' || getEffectiveFoodStatus(f, state.foodDonationRequests) === statusFilter,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food Donation Monitoring"
        description="Monitor Surplus and Planned food listings, NGO allocations, and batch handover status."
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
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">Food Offer</th>
                <th className="px-5 py-3">Provider</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Total / Remaining</th>
                <th className="px-5 py-3">Requests / Handovers</th>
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
                      {f.totalQuantity} {f.quantityUnit} ({rem} left)
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#64716D]">
                      {reqs.length} requests • {handovers.length} handover batches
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
  const getOrg = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goods Donation Monitoring"
        description="Monitor essential goods listings, allocations, and condition confirmations."
      />
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">Item</th>
                <th className="px-5 py-3">Provider</th>
                <th className="px-5 py-3">Category &amp; Condition</th>
                <th className="px-5 py-3">Total / Remaining</th>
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
                      {g.category} • {formatGoodsCondition(g.condition)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium">
                      {g.totalQuantity} {g.quantityUnit} ({rem} left)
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
  const getOrg = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Money Contribution Records Monitoring"
        description="Audit direct external money records. Pagirvu never processes or holds donated funds."
      />
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E9E6] bg-[#F7F8F6] text-xs font-semibold uppercase text-[#64716D]">
                <th className="px-5 py-3">Donor Provider</th>
                <th className="px-5 py-3">Recipient NGO</th>
                <th className="px-5 py-3">Donor-Reported</th>
                <th className="px-5 py-3">NGO-Confirmed</th>
                <th className="px-5 py-3">Date &amp; Ref</th>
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
