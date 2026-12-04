import React from 'react';
import {
  CheckSquare,
  Clock,
  Coins,
  Package,
  PlusCircle,
  Truck,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { formatCurrency } from '../../utils/format';

export const ProviderDashboard: React.FC = () => {
  const { state, currentOrganisation } = useDemoApp();
  if (!currentOrganisation) return null;

  const orgId = currentOrganisation.id;
  const myFood = state.foodDonations.filter((f) => f.providerOrganisationId === orgId);
  const myGoods = state.goodsDonations.filter((g) => g.providerOrganisationId === orgId);

  const myFoodIds = new Set(myFood.map((f) => f.id));
  const myGoodsIds = new Set(myGoods.map((g) => g.id));

  const myFoodReqs = state.foodDonationRequests.filter((r) => myFoodIds.has(r.foodDonationId));
  const myGoodsReqs = state.goodsDonationRequests.filter((r) => myGoodsIds.has(r.goodsDonationId));

  const pendingReqs = [...myFoodReqs, ...myGoodsReqs].filter(
    (r) => r.status === 'PENDING' || r.status === 'REVISION_PROPOSED',
  );
  const acceptedAllocs = [...myFoodReqs, ...myGoodsReqs].filter(
    (r) => r.status === 'ACCEPTED',
  );

  const myAcceptedFoodIds = new Set(
    myFoodReqs.filter((r) => r.status === 'ACCEPTED').map((r) => r.id),
  );
  const myAcceptedGoodsIds = new Set(
    myGoodsReqs.filter((r) => r.status === 'ACCEPTED').map((r) => r.id),
  );

  const completedHandovers =
    state.foodHandovers.filter(
      (h) =>
        myAcceptedFoodIds.has(h.foodDonationRequestId) &&
        (h.confirmationStatus === 'RECEIVED' || h.confirmationStatus === 'PARTIALLY_RECEIVED'),
    ).length +
    state.goodsHandovers.filter(
      (h) =>
        myAcceptedGoodsIds.has(h.goodsDonationRequestId) &&
        (h.confirmationStatus === 'RECEIVED' || h.confirmationStatus === 'PARTIALLY_RECEIVED'),
    ).length;

  const reportedMoney = state.moneyDonations
    .filter((m) => m.donorOrganisationId === orgId)
    .reduce((sum, m) => sum + m.reportedAmount, 0);

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Provider Dashboard — ${currentOrganisation.name}`}
        description="Manage food and goods listings, respond to NGO requirements, track handover batches, and record direct external money contributions."
        actions={
          canDonate ? (
            <div className="flex flex-wrap gap-2">
              {currentOrganisation.offersFood && (
                <Link
                  to="/provider/food-donations/new"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> Add Food Offer
                </Link>
              )}
              {currentOrganisation.offersGoods && (
                <Link
                  to="/provider/goods-donations/new"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> Add Goods Offer
                </Link>
              )}
            </div>
          ) : undefined
        }
      />

      <OrgStatusGateBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Active Food Offers"
          value={myFood.filter((f) => f.status !== 'CLOSED' && f.status !== 'EXPIRED').length}
          subtitle={`${myFood.length} total food listings`}
          icon={Utensils}
          tone="forest"
          to="/provider/food-donations"
        />
        <StatCard
          title="Active Goods Offers"
          value={myGoods.filter((g) => g.status !== 'CLOSED' && g.status !== 'EXPIRED').length}
          subtitle={`${myGoods.length} total goods listings`}
          icon={Package}
          tone="sky"
          to="/provider/goods-donations"
        />
        <StatCard
          title="Pending Requests"
          value={pendingReqs.length}
          subtitle="Includes revision proposals"
          icon={Clock}
          tone="amber"
          to="/provider/requests"
        />
        <StatCard
          title="Accepted Allocations"
          value={acceptedAllocs.length}
          subtitle="NGO-specific quantity allocations"
          icon={CheckSquare}
          tone="forest"
          to="/provider/handovers"
        />
        <StatCard
          title="Completed Handovers"
          value={completedHandovers}
          subtitle="Confirmed received by NGO"
          icon={Truck}
          tone="navy"
          to="/provider/handovers"
        />
        <StatCard
          title="Reported Money Contributions"
          value={formatCurrency(reportedMoney)}
          subtitle="Paid directly outside Pagirvu"
          icon={Coins}
          tone="amber"
          to="/provider/money"
        />
      </div>

      {/* Quick Activity Snapshot */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">Your Food Listings</h2>
            <Link
              to="/provider/food-donations"
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              View All →
            </Link>
          </div>
          {myFood.length === 0 ? (
            <p className="text-sm text-slate-500">No food listings created yet.</p>
          ) : (
            <div className="space-y-2.5">
              {myFood.slice(0, 4).map((f) => (
                <Link
                  key={f.id}
                  to={`/provider/food-donations/${f.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:border-forest-700/50"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{f.foodName}</p>
                    <p className="text-xs text-slate-500">
                      {f.totalQuantity} {f.quantityUnit} • {f.foodType}
                    </p>
                  </div>
                  <StatusBadge status={f.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">Open NGO Requirements</h2>
            <Link
              to="/provider/requirements"
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              Browse &amp; Respond →
            </Link>
          </div>
          <div className="space-y-2.5">
            {state.foodRequirements
              .filter((r) => r.status === 'OPEN' || r.status === 'PARTIALLY_FULFILLED')
              .slice(0, 3)
              .map((req) => {
                const ngo = state.organisations.find((o) => o.id === req.ngoOrganisationId);
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{req.title}</p>
                      <p className="text-xs text-slate-500">
                        {ngo?.name} • {req.requiredQuantity} {req.quantityUnit} • {req.location}
                      </p>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};
