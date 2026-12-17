import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  IndianRupee,
  PackageCheck,
  Search,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import {
  formatDate,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
} from '../../utils/format';

export const NgoDashboard: React.FC = () => {
  const { state, currentOrganisation, currentUser } = useDemoApp();
  const orgId = currentOrganisation?.id ?? '';

  const availableFoodOffers = state.foodDonations.filter((f) => {
    const eff = getEffectiveFoodStatus(f, state.foodDonationRequests);
    return (
      (eff === 'AVAILABLE' || eff === 'PARTIALLY_ALLOCATED') &&
      getFoodRemainingQuantity(f, state.foodDonationRequests) > 0
    );
  });

  const availableGoodsOffers = state.goodsDonations.filter(
    (g) =>
      (g.status === 'AVAILABLE' || g.status === 'PARTIALLY_ALLOCATED') &&
      getGoodsRemainingQuantity(g, state.goodsDonationRequests) > 0,
  );

  const incomingOffersCount =
    state.foodDonationRequests.filter(
      (r) =>
        r.ngoOrganisationId === orgId &&
        (r.status === 'REVISION_PROPOSED' ||
          (r.initiatedBy === 'PROVIDER' && r.status === 'PENDING')),
    ).length +
    state.goodsDonationRequests.filter(
      (r) =>
        r.ngoOrganisationId === orgId &&
        (r.status === 'REVISION_PROPOSED' ||
          (r.initiatedBy === 'PROVIDER' && r.status === 'PENDING')),
    ).length;

  const myFoodReqIds = new Set(
    state.foodDonationRequests.filter((r) => r.ngoOrganisationId === orgId).map((r) => r.id),
  );
  const myGoodsReqIds = new Set(
    state.goodsDonationRequests.filter((r) => r.ngoOrganisationId === orgId).map((r) => r.id),
  );

  const awaitingReceiptsCount =
    state.foodHandovers.filter(
      (h) => myFoodReqIds.has(h.foodDonationRequestId) && h.confirmationStatus === 'HANDED_OVER',
    ).length +
    state.goodsHandovers.filter(
      (h) => myGoodsReqIds.has(h.goodsDonationRequestId) && h.confirmationStatus === 'HANDED_OVER',
    ).length;

  const pendingMoneyReports = state.moneyDonations.filter(
    (m) => m.ngoOrganisationId === orgId && m.confirmationStatus === 'REPORTED',
  ).length;

  const myFoodHandoverIds = new Set(
    state.foodHandovers.filter((h) => myFoodReqIds.has(h.foodDonationRequestId)).map((h) => h.id),
  );
  const myGoodsHandoverIds = new Set(
    state.goodsHandovers.filter((h) => myGoodsReqIds.has(h.goodsDonationRequestId)).map((h) => h.id),
  );

  const distributedUnits =
    state.foodDistributions
      .filter((d) => myFoodHandoverIds.has(d.foodHandoverConfirmationId))
      .reduce((sum, d) => sum + d.distributedQuantity, 0) +
    state.goodsDistributions
      .filter((d) => myGoodsHandoverIds.has(d.goodsHandoverConfirmationId))
      .reduce((sum, d) => sum + d.distributedQuantity, 0);

  const myPublishedReqs = [
    ...state.foodRequirements
      .filter((r) => r.ngoOrganisationId === orgId)
      .map((r) => ({
        id: r.id,
        kind: 'FOOD' as const,
        title: r.title,
        qty: `${r.requiredQuantity} ${r.quantityUnit}`,
        status: r.status,
        date: r.requiredDate,
        to: '/ngo/food-requirements',
      })),
    ...state.goodsRequirements
      .filter((r) => r.ngoOrganisationId === orgId)
      .map((r) => ({
        id: r.id,
        kind: 'GOODS' as const,
        title: r.itemName,
        qty: `${r.requiredQuantity} ${r.quantityUnit}`,
        status: r.status,
        date: r.requiredByDate,
        to: '/ngo/goods-requirements',
      })),
  ];

  const combinedAvailableOffers = [
    ...availableFoodOffers.map((f) => ({
      id: f.id,
      kind: 'FOOD' as const,
      title: f.foodName,
      providerId: f.providerOrganisationId,
      remaining: `${getFoodRemainingQuantity(f, state.foodDonationRequests)} ${f.quantityUnit}`,
      date: f.lastConsumptionDatetime,
      status: getEffectiveFoodStatus(f, state.foodDonationRequests),
      to: '/ngo/available-food',
    })),
    ...availableGoodsOffers.map((g) => ({
      id: g.id,
      kind: 'GOODS' as const,
      title: g.itemName,
      providerId: g.providerOrganisationId,
      remaining: `${getGoodsRemainingQuantity(g, state.goodsDonationRequests)} ${g.quantityUnit}`,
      date: g.availabilityDate,
      status: g.status,
      to: '/ngo/available-goods',
    })),
  ];

  const getOrgName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? 'Provider';

  const firstName = currentUser?.fullName?.split(' ')[0] ?? 'NGO';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#182329]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#64716D]">
            {currentOrganisation?.name ?? 'NGO / Trust'} · Request available offers, publish requirements, confirm receipts, and log beneficiary distributions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/ngo/available-food" className="pg-btn-primary">
            <Search className="h-4 w-4" />
            Browse Food Offers
          </Link>
          <Link to="/ngo/food-requirements" className="pg-btn-secondary">
            <ClipboardList className="h-4 w-4 text-[#126B43]" />
            Publish Need
          </Link>
        </div>
      </div>

      <OrgStatusGateBanner />

      {/* 4 Focused KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Available Offers"
          value={availableFoodOffers.length + availableGoodsOffers.length}
          subtitle={`${availableFoodOffers.length} Food · ${availableGoodsOffers.length} Goods`}
          icon={UtensilsCrossed}
          tone="forest"
          to="/ngo/available-food"
        />
        <StatCard
          title="Incoming &amp; Receipts"
          value={incomingOffersCount + awaitingReceiptsCount}
          subtitle={`${incomingOffersCount} incoming · ${awaitingReceiptsCount} receipt confirmation`}
          icon={PackageCheck}
          tone="amber"
          to="/ngo/handover-confirmation"
        />
        <StatCard
          title="Money Reports to Verify"
          value={pendingMoneyReports}
          subtitle="Direct bank / UPI reports"
          icon={IndianRupee}
          tone="sky"
          to="/ngo/money"
        />
        <StatCard
          title="Distributed to Beneficiaries"
          value={distributedUnits}
          subtitle="Total Food &amp; Goods units logged"
          icon={Users}
          tone="navy"
          to="/ngo/distribution"
        />
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Available Offers cleanly separated from Action Items */}
        <section className="xl:col-span-7 flex flex-col rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E9E6] px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#182329]">
                Available Offers (Requestable)
              </h2>
              <p className="text-[12px] text-[#64716D]">
                Verified non-expired Food and Goods listings ready for NGO request
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/ngo/available-food"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                Food ({availableFoodOffers.length})
              </Link>
              <Link
                to="/ngo/available-goods"
                className="text-[12px] font-semibold text-[#D97706] hover:underline"
              >
                Goods ({availableGoodsOffers.length})
              </Link>
            </div>
          </div>

          {combinedAvailableOffers.length === 0 ? (
            <div className="p-6 text-[13px] text-[#64716D]">
              {currentOrganisation?.verificationStatus === 'APPROVED' &&
              currentOrganisation?.organisationStatus === 'ACTIVE'
                ? 'No active non-expired Food or Goods offers available right now. You can publish NGO requirements to notify verified Providers.'
                : 'Available Food and Goods offers remain hidden until your Trust / NGO verification is approved by an Admin.'}
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead className="pg-table-head">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Offer</th>
                    <th className="px-5 py-3 font-semibold">Remaining</th>
                    <th className="px-5 py-3 font-semibold">Consume / Avail</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Discover</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F3]">
                  {combinedAvailableOffers.slice(0, 6).map((item) => (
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
                          <div className="min-w-0">
                            <div className="font-semibold text-[#182329] truncate max-w-[180px]">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#64716D] truncate max-w-[180px]">
                              {getOrgName(item.providerId)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[12px] font-medium text-[#182329] whitespace-nowrap">
                        {item.remaining}
                      </td>
                      <td className="px-5 py-3 text-[12px] text-[#64716D] whitespace-nowrap">
                        {formatDate(item.date)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={item.to}
                          className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#126B43] hover:underline"
                        >
                          Inspect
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

        {/* Right: NGO Confirmation Action Queue + Published Requirements */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3">
            <h2 className="text-[15px] font-semibold text-[#182329]">
              Confirmations &amp; Incoming Actions
            </h2>

            <Link
              to="/ngo/handover-confirmation"
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 hover:border-[#C5D2CB]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF0D2] text-[#94600A]">
                  <PackageCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#182329]">
                    Confirm Handed-Over Receipts ({awaitingReceiptsCount})
                  </div>
                  <div className="text-[11px] text-[#64716D]">Record received qty &amp; flag discrepancies</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>

            <Link
              to="/ngo/incoming-donations"
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 hover:border-[#C5D2CB]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DFF2E3] text-[#176B3C]">
                  <ArrowDownToLine className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#182329]">
                    Provider Proposals ({incomingOffersCount})
                  </div>
                  <div className="text-[11px] text-[#64716D]">Accept or revise provider offers</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>

            <Link
              to="/ngo/money"
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 hover:border-[#C5D2CB]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E3EFFB] text-[#285D99]">
                  <IndianRupee className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-[#182329]">
                    Verify Direct Money Reports ({pendingMoneyReports})
                  </div>
                  <div className="text-[11px] text-[#64716D]">Confirm or dispute external transfers</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>
          </section>

          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#182329]">My Active Requirements</h2>
              <Link
                to="/ngo/distribution"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                Distributions →
              </Link>
            </div>
            <div className="space-y-2">
              {myPublishedReqs.slice(0, 4).map((req) => (
                <Link
                  key={`${req.kind}-${req.id}`}
                  to={req.to}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#F1F5F3] bg-[#F7F8F6] px-3 py-2 hover:border-[#C5D2CB]"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#182329] truncate">
                      {req.title}
                    </div>
                    <div className="text-[11px] text-[#64716D]">
                      {req.kind} · {req.qty} · {formatDate(req.date)}
                    </div>
                  </div>
                  <StatusBadge status={req.status} />
                </Link>
              ))}
              {myPublishedReqs.length === 0 && (
                <p className="text-[12px] text-[#64716D]">No requirements published yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
