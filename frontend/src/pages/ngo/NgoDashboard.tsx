import React from 'react';
import {
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  HandHeart,
  Package,
  Truck,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';

export const NgoDashboard: React.FC = () => {
  const { state, currentOrganisation } = useDemoApp();
  if (!currentOrganisation) return null;

  const ngoId = currentOrganisation.id;

  const activeReqs =
    state.foodRequirements.filter(
      (r) => r.ngoOrganisationId === ngoId && (r.status === 'OPEN' || r.status === 'PARTIALLY_FULFILLED'),
    ).length +
    state.goodsRequirements.filter(
      (r) => r.ngoOrganisationId === ngoId && (r.status === 'OPEN' || r.status === 'PARTIALLY_FULFILLED'),
    ).length;

  const myFoodReqs = state.foodDonationRequests.filter((r) => r.ngoOrganisationId === ngoId);
  const myGoodsReqs = state.goodsDonationRequests.filter((r) => r.ngoOrganisationId === ngoId);

  const acceptedFoodIds = new Set(
    myFoodReqs.filter((r) => r.status === 'ACCEPTED').map((r) => r.id),
  );
  const acceptedGoodsIds = new Set(
    myGoodsReqs.filter((r) => r.status === 'ACCEPTED').map((r) => r.id),
  );

  const pendingReqs = [...myFoodReqs, ...myGoodsReqs].filter(
    (r) => r.status === 'PENDING' || r.status === 'REVISION_PROPOSED',
  );

  const pendingReceipts =
    state.foodHandovers.filter(
      (h) => acceptedFoodIds.has(h.foodDonationRequestId) && h.confirmationStatus === 'HANDED_OVER',
    ).length +
    state.goodsHandovers.filter(
      (h) => acceptedGoodsIds.has(h.goodsDonationRequestId) && h.confirmationStatus === 'HANDED_OVER',
    ).length;

  const confirmedFoodHandovers = state.foodHandovers.filter(
    (h) => acceptedFoodIds.has(h.foodDonationRequestId) && h.quantityReceived !== null,
  );
  const confirmedGoodsHandovers = state.goodsHandovers.filter(
    (h) => acceptedGoodsIds.has(h.goodsDonationRequestId) && h.quantityReceived !== null,
  );
  const totalReceivedBatches = confirmedFoodHandovers.length + confirmedGoodsHandovers.length;

  const totalDistributed =
    state.foodDistributions
      .filter((d) => confirmedFoodHandovers.some((h) => h.id === d.foodHandoverConfirmationId))
      .reduce((s, d) => s + d.distributedQuantity, 0) +
    state.goodsDistributions
      .filter((d) => confirmedGoodsHandovers.some((h) => h.id === d.goodsHandoverConfirmationId))
      .reduce((s, d) => s + d.distributedQuantity, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Trust / NGO Dashboard — ${currentOrganisation.name}`}
        description="Browse available food and goods offers, manage requirements, confirm physical receipts, and track beneficiary distributions."
      />
      <OrgStatusGateBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Requirements"
          value={activeReqs}
          subtitle="Published Food & Goods needs"
          icon={ClipboardList}
          tone="forest"
          to="/ngo/food-requirements"
        />
        <StatCard
          title="Incoming Food Donations"
          value={acceptedFoodIds.size}
          subtitle="Accepted food allocations"
          icon={Utensils}
          tone="forest"
          to="/ngo/incoming-donations"
        />
        <StatCard
          title="Incoming Goods Donations"
          value={acceptedGoodsIds.size}
          subtitle="Accepted goods allocations"
          icon={Package}
          tone="sky"
          to="/ngo/incoming-donations"
        />
        <StatCard
          title="Pending Requests"
          value={pendingReqs.length}
          subtitle="Includes revision proposals"
          icon={CheckSquare}
          tone="amber"
          to="/ngo/requests"
        />
        <StatCard
          title="Pending Receipt Confirmations"
          value={pendingReceipts}
          subtitle="Batches handed over by providers"
          icon={ClipboardCheck}
          tone="amber"
          to="/ngo/handover-confirmation"
        />
        <StatCard
          title="Total Donations Received"
          value={totalReceivedBatches}
          subtitle="Confirmed handover batches"
          icon={Truck}
          tone="navy"
          to="/ngo/handover-confirmation"
        />
        <StatCard
          title="Distribution Summary"
          value={`${totalDistributed} units`}
          subtitle="Phase 5 beneficiary records"
          icon={HandHeart}
          tone="forest"
          to="/ngo/distribution"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">
              Requests &amp; Revisions Needing Your Decision
            </h2>
            <Link to="/ngo/requests" className="text-xs font-semibold text-forest-800 hover:underline">
              Open Requests →
            </Link>
          </div>
          {pendingReqs.length === 0 ? (
            <p className="text-sm text-slate-500">No pending requests or revision proposals.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingReqs.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-navy-900">
                      Request #{r.id} ({r.initiatedBy}-initiated)
                    </p>
                    <p className="text-slate-600">
                      Proposed: {r.proposedQuantity}
                      {r.revisedQuantity ? ` • Revised: ${r.revisedQuantity}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">
              Available Food &amp; Goods Offers
            </h2>
            <Link
              to="/ngo/available-food"
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              Browse Food →
            </Link>
          </div>
          <div className="space-y-2.5">
            {state.foodDonations
              .filter((f) => f.status === 'AVAILABLE' || f.status === 'PARTIALLY_ALLOCATED')
              .slice(0, 3)
              .map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-navy-900">{f.foodName}</p>
                    <p className="text-slate-500">
                      {f.foodType} • {f.location}
                    </p>
                  </div>
                  <StatusBadge status={f.status} />
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
