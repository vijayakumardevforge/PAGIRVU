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
import { useLanguage } from '../../context/LanguageContext';
import {
  formatCurrency,
  formatDate,
  formatQuantityUnit,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getFoodSentForRequest,
  getGoodsRemainingQuantity,
  getGoodsSentForRequest,
  isFoodExpired,
} from '../../utils/format';

export const ProviderDashboard: React.FC = () => {
  const { state, currentOrganisation, currentUser } = useDemoApp();
  const { tr, language } = useLanguage();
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
        qtyLabel: `${r.requiredQuantity} ${formatQuantityUnit(r.quantityUnit, language)}`,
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
        qtyLabel: `${r.requiredQuantity} ${formatQuantityUnit(r.quantityUnit, language)}`,
        location: r.location,
        date: r.requiredByDate,
        ngoId: r.ngoOrganisationId,
      })),
  ];

  const myMoney = state.moneyDonations.filter((m) => m.donorOrganisationId === orgId);
  const totalMoneyReported = myMoney.reduce((sum, m) => sum + m.reportedAmount, 0);

  const getOrgName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? tr('Organisation', 'நிறுவனம்');

  const recentOffers = [
    ...myFood.map((f) => {
      const eff = getEffectiveFoodStatus(f, state.foodDonationRequests);
      const rem = getFoodRemainingQuantity(f, state.foodDonationRequests);
      return {
        id: f.id,
        kind: 'FOOD' as const,
        title: f.foodName,
        status: eff,
        remainingLabel: `${rem} / ${f.totalQuantity} ${formatQuantityUnit(f.quantityUnit, language)}`,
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
        remainingLabel: `${rem} / ${g.totalQuantity} ${formatQuantityUnit(g.quantityUnit, language)}`,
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
            {tr(`Welcome back, ${firstName}`, `நல்வரவு, ${firstName}`)}
          </h1>
          <p className="mt-0.5 text-[14px] text-[#64716D]">
            {currentOrganisation?.name ?? 'Donor / Provider'} ·{' '}
            {tr(
              'Manage Food & Goods offers, NGO requests, and handovers.',
              'உணவு & பொருட்கள் வழங்கல்கள், NGO கோரிக்கைகள் மற்றும் ஒப்படைப்புகளை நிர்வகிக்கவும்.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canParticipate ? (
            <>
              <Link to="/provider/food-donations/new" className="pg-btn-primary">
                <Plus className="h-4 w-4" />
                {tr('Publish Food', 'உணவு பதிவிடு')}
              </Link>
              <Link to="/provider/goods-donations/new" className="pg-btn-secondary">
                <Plus className="h-4 w-4 text-[#D97706]" />
                {tr('Publish Goods', 'பொருள் பதிவிடு')}
              </Link>
            </>
          ) : (
            <Link to="/provider/profile" className="pg-btn-secondary">
              {tr('Complete Verification Profile', 'Verification Profile-ஐ நிறைவுசெய்')}
            </Link>
          )}
        </div>
      </div>

      <OrgStatusGateBanner />

      {/* 4 Focused KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={tr('Active Offers', 'செயலில் உள்ளவை')}
          value={activeFoodCount + activeGoodsCount}
          subtitle={`${activeFoodCount} ${tr('Food', 'உணவு')} · ${activeGoodsCount} ${tr('Goods', 'பொருட்கள்')}`}
          icon={UtensilsCrossed}
          tone="forest"
          to="/provider/food-donations"
        />
        <StatCard
          title={tr('Pending NGO Requests', 'NGO கோரிக்கைகள்')}
          value={pendingIncomingRequests}
          subtitle={tr('Awaiting accept / revise', 'ஒப்புதல் / திருத்த நிலுவை')}
          icon={Inbox}
          tone="amber"
          to="/provider/requests"
        />
        <StatCard
          title={tr('Pending Handovers', 'நிலுவை ஒப்படைப்புகள்')}
          value={awaitingHandovers}
          subtitle={`${acceptedFoodReqs.length + acceptedGoodsReqs.length} ${tr('total accepted', 'ஏற்றுக்கொண்டவை')}`}
          icon={Truck}
          tone="sky"
          to="/provider/handovers"
        />
        <StatCard
          title={tr('External Money Logged', 'நேரடி நிதி பதிவு')}
          value={formatCurrency(totalMoneyReported)}
          subtitle={`${myMoney.length} ${tr('direct bank/UPI record(s)', 'Bank / UPI பதிவுகள்')}`}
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
              <h2 className="text-[16px] font-semibold text-[#182329]">
                {tr('My Recent Offers', 'எனது சமீபத்திய வழங்கல்கள்')}
              </h2>
              <p className="text-[12px] text-[#64716D]">
                {tr(
                  'Food and Goods listings published by your organisation',
                  'உங்கள் நிறுவனம் வெளியிட்ட உணவு மற்றும் பொருட்கள் பட்டியல்கள்',
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/provider/food-donations"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                {tr('All Food', 'அனைத்து உணவு')}
              </Link>
              <Link
                to="/provider/goods-donations"
                className="text-[12px] font-semibold text-[#D97706] hover:underline"
              >
                {tr('All Goods', 'அனைத்து பொருட்கள்')}
              </Link>
            </div>
          </div>

          {recentOffers.length === 0 ? (
            <div className="p-6 text-[13px] text-[#64716D]">
              {tr(
                'No Food or Goods offers published yet. Use the publish buttons above once verified.',
                'இன்னும் உணவு அல்லது பொருட்கள் வழங்கல்கள் பதிவிடப்படவில்லை. Verification முடிந்ததும் மேலே உள்ள பொத்தான்களைப் பயன்படுத்தவும்.',
              )}
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-[13px]">
                <thead className="pg-table-head">
                  <tr>
                    <th className="px-5 py-3 font-semibold">{tr('Category & Listing', 'வகை & பட்டியல்')}</th>
                    <th className="px-5 py-3 font-semibold">{tr('Remaining', 'மீதம்')}</th>
                    <th className="px-5 py-3 font-semibold">{tr('Date', 'தேதி')}</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">{tr('Open', 'திற')}</th>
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
                            {item.kind === 'FOOD' ? tr('FOOD', 'உணவு') : tr('GOODS', 'பொருட்கள்')}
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
                          {tr('Manage', 'நிர்வகி')}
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
            <h2 className="text-[15px] font-semibold text-[#182329]">
              {tr('Workflow Actions', 'பணிச்செயல்கள்')}
            </h2>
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
                    {tr('Incoming NGO Requests', 'வரும் NGO கோரிக்கைகள்')} ({pendingIncomingRequests})
                  </div>
                  <div className="text-[11px] text-[#64716D]">
                    {tr('Accept, propose revision, or decline', 'ஏற்கவும், திருத்தம் கூறவும் அல்லது நிராகரிக்கவும்')}
                  </div>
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
                    {tr('Handover Batches', 'ஒப்படைப்பு தொகுப்புகள்')} ({awaitingHandovers}{' '}
                    {tr('awaiting dispatch', 'அனுப்ப காத்திருக்கிறது')})
                  </div>
                  <div className="text-[11px] text-[#64716D]">
                    {tr('Create batch & mark handed over', 'தொகுப்பு உருவாக்கி ஒப்படைத்ததாகக் குறி')}
                  </div>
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
                    {tr('Record Direct Money Support', 'நேரடி நிதி உதவியைப் பதிவு செய்')}
                  </div>
                  <div className="text-[11px] text-[#64716D]">
                    {tr(
                      'Log bank / UPI reference for NGO verification',
                      'NGO சரிபார்ப்புக்கு Bank / UPI குறிப்பைப் பதிவு செய்யவும்',
                    )}
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#64716D]" />
            </Link>
          </section>

          <section className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#126B43]" />
                <h2 className="text-[15px] font-semibold text-[#182329]">
                  {tr('Open NGO Needs', 'திறந்த NGO தேவைகள்')}
                </h2>
              </div>
              <Link
                to="/provider/requirements"
                className="text-[12px] font-semibold text-[#126B43] hover:underline"
              >
                {tr('View All', 'அனைத்தும்')} ({openNgoNeeds.length}) →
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
                <p className="text-[12px] text-[#64716D]">
                  {tr(
                    'No open NGO requirements currently posted.',
                    'தற்போது திறந்த NGO தேவைகள் எதுவும் பதிவிடப்படவில்லை.',
                  )}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
