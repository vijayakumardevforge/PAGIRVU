import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  ClipboardList,
  Inbox,
  IndianRupee,
  Package,
  Plus,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import {
  formatCurrency,
  formatDate,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getFoodSentForRequest,
  getGoodsRemainingQuantity,
  getGoodsSentForRequest,
  isFoodExpired,
} from '../../utils/format';

export const ProviderDashboard: React.FC = () => {
  const { state, currentOrganisation, currentUser } = useDemoApp();
  const orgId = currentOrganisation?.id ?? '';

  const canParticipate =
    currentOrganisation?.verificationStatus === 'APPROVED' &&
    currentOrganisation?.organisationStatus === 'ACTIVE';

  const myFood = state.foodDonations.filter((f) => f.providerOrganisationId === orgId);
  const myGoods = state.goodsDonations.filter((g) => g.providerOrganisationId === orgId);

  const activeFoodCount = myFood.filter((f) => {
    const eff = getEffectiveFoodStatus(f, state.foodDonationRequests);
    return eff === 'AVAILABLE' || eff === 'PARTIALLY_ALLOCATED';
  }).length;

  const activeGoodsCount = myGoods.filter(
    (g) => g.status === 'AVAILABLE' || g.status === 'PARTIALLY_ALLOCATED',
  ).length;

  const myFoodIds = new Set(myFood.map((f) => f.id));
  const myGoodsIds = new Set(myGoods.map((g) => g.id));

  const pendingIncomingRequests =
    state.foodDonationRequests.filter(
      (r) =>
        myFoodIds.has(r.foodDonationId) &&
        r.initiatedBy === 'NGO' &&
        (r.status === 'PENDING' || r.status === 'REVISION_PROPOSED'),
    ).length +
    state.goodsDonationRequests.filter(
      (r) =>
        myGoodsIds.has(r.goodsDonationId) &&
        r.initiatedBy === 'NGO' &&
        (r.status === 'PENDING' || r.status === 'REVISION_PROPOSED'),
    ).length;

  const acceptedFoodReqs = state.foodDonationRequests.filter(
    (r) => myFoodIds.has(r.foodDonationId) && r.status === 'ACCEPTED',
  );
  const acceptedGoodsReqs = state.goodsDonationRequests.filter(
    (r) => myGoodsIds.has(r.goodsDonationId) && r.status === 'ACCEPTED',
  );

  const awaitingHandovers =
    acceptedFoodReqs.filter(
      (r) =>
        (r.agreedQuantity ?? r.proposedQuantity) >
        getFoodSentForRequest(r.id, state.foodHandovers),
    ).length +
    acceptedGoodsReqs.filter(
      (r) =>
        (r.agreedQuantity ?? r.proposedQuantity) >
        getGoodsSentForRequest(r.id, state.goodsHandovers),
    ).length;

  const openNgoNeeds = [
    ...state.foodRequirements
      .filter((r) => r.status === 'OPEN' || r.status === 'PARTIALLY_FULFILLED')
      .map((r) => ({
        id: r.id,
        category: 'FOOD' as const,
        title: r.title,
        qtyLabel: `${r.requiredQuantity} ${r.quantityUnit}`,
        location: r.location,
        date: r.requiredDate,
        ngoId: r.ngoOrganisationId,
      })),
    ...state.goodsRequirements
      .filter((r) => r.status === 'OPEN' || r.status === 'PARTIALLY_FULFILLED')
      .map((r) => ({
        id: r.id,
        category: 'GOODS' as const,
        title: r.itemName,
        qtyLabel: `${r.requiredQuantity} ${r.quantityUnit}`,
        location: r.location,
        date: r.requiredByDate,
        ngoId: r.ngoOrganisationId,
      })),
  ];

  const myMoney = state.moneyDonations.filter((m) => m.donorOrganisationId === orgId);
  const totalMoneyReported = myMoney.reduce((sum, m) => sum + m.reportedAmount, 0);

  const getOrgName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? 'Organisation';

  const recentOffers = [
    ...myFood.map((f) => {
      const eff = getEffectiveFoodStatus(f, state.foodDonationRequests);
      const rem = getFoodRemainingQuantity(f, state.foodDonationRequests);
      return {
        id: f.id,
        kind: 'FOOD' as const,
        title: f.foodName,
        status: eff,
        remainingLabel: `${rem} / ${f.totalQuantity} ${f.quantityUnit}`,
        dateLabel: f.availabilityDate,
        expired: isFoodExpired(f),
        createdAt: f.createdAt,
        to: `/provider/food-donations/${f.id}`,
      };
    }),
    ...myGoods.map((g) => {
      const rem = getGoodsRemainingQuantity(g, state.goodsDonationRequests);
      return {
        id: g.id,
        kind: 'GOODS' as const,
        title: g.itemName,
        status: g.status,
        remainingLabel: `${rem} / ${g.totalQuantity} ${g.quantityUnit}`,
        dateLabel: g.availabilityDate,
        expired: false,
        createdAt: g.createdAt,
        to: `/provider/goods-donations/${g.id}`,
      };
    }),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const firstName = currentUser?.fullName?.split(' ')[0] ?? 'Provider';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#182329]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#64716D]">
            {currentOrganisation?.name ?? 'Donor / Provider'} · Manage Food &amp; Goods offers, NGO requests, and handovers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canParticipate ? (
            <>
              <Link to="/provider/food-donations/new" className="pg-btn-primary">
                <Plus className="h-4 w-4" />
                Publish Food
              </Link>
              <Link to="/provider/goods-donations/new" className="pg-btn-secondary">
                <Plus className="h-4 w-4 text-[#D97706]" />
                Publish Goods
              </Link>
            </>
          ) : (
            <Link to="/provider/profile" className="pg-btn-secondary">
              Complete Verification Profile
            </Link>
          )}
        </div>
      </div>

      <OrgStatusGateBanner />

      {/* 4 Focused KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Offers"
          value={activeFoodCount + activeGoodsCount}
          subtitle={`${activeFoodCount} Food · ${activeGoodsCount} Goods`}
          icon={UtensilsCrossed}
          tone="forest"
          to="/provider/food-donations"
        />
        <StatCard
          title="Pending NGO Requests"
          value={pendingIncomingRequests}
          subtitle="Awaiting accept / revise"
          icon={Inbox}
          tone="amber"
          to="/provider/requests"
        />
        <StatCard
          title="Pending Handovers"
          value={awaitingHandovers}
          subtitle={`${acceptedFoodReqs.length + acceptedGoodsReqs.length} total accepted`}
          icon={Truck}
          tone="sky"
          to="/provider/handovers"
        />
        <StatCard
          title="External Money Logged"
          value={formatCurrency(totalMoneyReported)}
          subtitle={`${myMoney.length} direct bank/UPI record(s)`}
          icon={IndianRupee}
          tone="navy"
          to="/provider/money"
        />
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: My Recent Offers */}
        <section className="xl:col-span-7 flex flex-col rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E9E6] px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#182329]">My Recent Offers</h2>
              <p className="text-[12px] text-[#64716D]">
                Food and Goods listings published by your organisation
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/provider/food-donations"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                All Food
              </Link>
              <Link
                to="/provider/goods-donations"
                className="text-[12px] font-semibold text-[#D97706] hover:underline"
              >
                All Goods
              </Link>
            </div>
          </div>

          {recentOffers.length === 0 ? (
            <div className="p-6 text-[13px] text-[#64716D]">
              No Food or Goods offers published yet. Use the publish buttons above once verified.
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead className="pg-table-head">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Category &amp; Listing</th>
                    <th className="px-5 py-3 font-semibold">Remaining</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F3]">
                  {recentOffers.slice(0, 6).map((item) => (
                    <tr key={`${item.kind}-${item.id}`} className="hover:bg-[#F7F8F6]/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              item.kind === 'FOOD'
                                ? 'bg-[#DFF2E3] text-[#176B3C]'
                                : 'bg-[#FFF0D2] text-[#94600A]'
                            }`}
                          >
                            {item.kind}
                          </span>
                          <span className="font-semibold text-[#182329] truncate max-w-[190px]">
                            {item.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[12px] font-medium text-[#182329] whitespace-nowrap">
                        {item.remainingLabel}
                      </td>
                      <td className="px-5 py-3 text-[12px] text-[#64716D] whitespace-nowrap">
                        {formatDate(item.dateLabel)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={item.to}
                          className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#126B43] hover:underline"
                        >
                          Manage
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right: Quick Action Queue + Open NGO Requirements */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3">
            <h2 className="text-[15px] font-semibold text-[#182329]">Workflow Actions</h2>
            <Link
              to="/provider/requests"
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 hover:border-[#C5D2CB]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF0D2] text-[#94600A]">
                  <Inbox className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#182329]">
                    Incoming NGO Requests ({pendingIncomingRequests})
                  </div>
                  <div className="text-[11px] text-[#64716D]">Accept, propose revision, or decline</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>

            <Link
              to="/provider/handovers"
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 hover:border-[#C5D2CB]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E3EFFB] text-[#285D99]">
                  <Truck className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#182329]">
                    Handover Batches ({awaitingHandovers} awaiting dispatch)
                  </div>
                  <div className="text-[11px] text-[#64716D]">Create batch &amp; mark handed over</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>

            <Link
              to="/provider/money"
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 hover:border-[#C5D2CB]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DFF2E3] text-[#176B3C]">
                  <IndianRupee className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#182329]">
                    Record Direct Money Support
                  </div>
                  <div className="text-[11px] text-[#64716D]">Log bank / UPI reference for NGO verification</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>
          </section>

          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#126B43]" />
                <h2 className="text-[15px] font-semibold text-[#182329]">Open NGO Needs</h2>
              </div>
              <Link
                to="/provider/requirements"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                View All ({openNgoNeeds.length}) →
              </Link>
            </div>
            <div className="space-y-2.5">
              {openNgoNeeds.slice(0, 4).map((need) => (
                <Link
                  key={`${need.category}-${need.id}`}
                  to="/provider/requirements"
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#F1F5F3] bg-[#F7F8F6] px-3 py-2 hover:border-[#C5D2CB]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Package
                        className={`h-3.5 w-3.5 shrink-0 ${
                          need.category === 'FOOD' ? 'text-[#126B43]' : 'text-[#D97706]'
                        }`}
                      />
                      <span className="text-[13px] font-semibold text-[#182329] truncate">
                        {need.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64716D] truncate">
                      {getOrgName(need.ngoId)} · {need.qtyLabel}
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[#64716D]">
                    {formatDate(need.date)}
                  </span>
                </Link>
              ))}
              {openNgoNeeds.length === 0 && (
                <p className="text-[12px] text-[#64716D]">No open NGO requirements currently posted.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
