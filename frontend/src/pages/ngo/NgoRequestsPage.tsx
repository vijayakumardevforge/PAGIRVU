import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { getEffectiveFoodStatus } from '../../utils/format';

export const NgoRequestsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [tab, setTab] = useState<'FOOD' | 'GOODS'>('FOOD');

  if (!currentUser || !currentOrganisation) return null;

  const myFoodReqs = state.foodDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );
  const myGoodsReqs = state.goodsDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );

  const getProviderOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getProviderName = (id: string) => getProviderOrg(id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donation Requests & Provider Responses"
        description="Accept or reject provider responses to your requirements, or accept/reject revised quantity proposals."
      />
      <OrgStatusGateBanner />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('FOOD')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'FOOD' ? 'bg-[#126B43] text-white' : 'border border-[#E5E9E6] bg-white'
          }`}
        >
          Food Requests ({myFoodReqs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('GOODS')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'GOODS' ? 'bg-[#126B43] text-white' : 'border border-[#E5E9E6] bg-white'
          }`}
        >
          Goods Requests ({myGoodsReqs.length})
        </button>
      </div>

      {tab === 'FOOD' ? (
        <div className="space-y-4">
          {myFoodReqs.map((r) => {
            const offer = state.foodDonations.find((f) => f.id === r.foodDonationId);
            if (!offer) return null;
            const effectiveOfferStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
            const offerBlocked =
              effectiveOfferStatus === 'EXPIRED' || effectiveOfferStatus === 'CLOSED';
            const canDecideProviderResponse =
              r.initiatedBy === 'PROVIDER' && r.status === 'PENDING';
            const canDecideRevision = r.status === 'REVISION_PROPOSED';
            const hasFoodHandoverStarted = state.foodHandovers.some(
              (h) => h.foodDonationRequestId === r.id,
            );
            const canCancelRequest =
              r.status === 'PENDING' ||
              r.status === 'REVISION_PROPOSED' ||
              (r.status === 'ACCEPTED' && !hasFoodHandoverStarted);

            return (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-navy-900">{offer.foodName}</span>
                      <StatusBadge status={r.status} />
                      {offerBlocked && <StatusBadge status={effectiveOfferStatus} />}
                      <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] font-medium text-[#46524E]">
                        Initiated by: {r.initiatedBy}
                      </span>
                    </div>
                    <p className="text-xs text-[#64716D]">
                      Provider: <strong>{getProviderName(offer.providerOrganisationId)}</strong> •{' '}
                      Proposed: <strong>{r.proposedQuantity} {offer.quantityUnit}</strong>
                      {r.revisedQuantity !== null && (
                        <>
                          {' '}
                          • Provider Proposed Revised Qty:{' '}
                          <strong className="text-amber-700">
                            {r.revisedQuantity} {offer.quantityUnit}
                          </strong>
                        </>
                      )}
                      {r.agreedQuantity !== null && (
                        <>
                          {' '}
                          • Agreed Allocation:{' '}
                          <strong className="text-emerald-700">
                            {r.agreedQuantity} {offer.quantityUnit}
                          </strong>
                        </>
                      )}
                    </p>
                    {r.decisionNote && (
                      <p className="text-xs text-[#64716D]">Note: {r.decisionNote}</p>
                    )}
                    {offerBlocked && (canDecideProviderResponse || canDecideRevision) && (
                      <p className="text-xs font-medium text-rose-700">
                        This food listing is {effectiveOfferStatus.toLowerCase()} — acceptance is disabled.
                      </p>
                    )}
                    <div className="pt-2">
                      <FoodDistanceInfoCard
                        compact
                        providerName={getProviderName(offer.providerOrganisationId)}
                        providerDistrict={
                          offer.district ?? getProviderOrg(offer.providerOrganisationId)?.city
                        }
                        providerLocation={offer.location}
                        providerLatitude={
                          offer.latitude ?? getProviderOrg(offer.providerOrganisationId)?.latitude ?? null
                        }
                        providerLongitude={
                          offer.longitude ??
                          getProviderOrg(offer.providerOrganisationId)?.longitude ??
                          null
                        }
                        ngoName={currentOrganisation.name}
                        ngoDistrict={currentOrganisation.city}
                        ngoLatitude={currentOrganisation.latitude ?? null}
                        ngoLongitude={currentOrganisation.longitude ?? null}
                        allowCrossDistrict={Boolean(offer.allowCrossDistrict)}
                        maxTransportDistanceKm={offer.maxTransportDistanceKm ?? null}
                        title="Food Location & Distance Before Accepting"
                      />
                    </div>
                  </div>

                  {canDecideProviderResponse && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={offerBlocked}
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Offer
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  )}

                  {canDecideRevision && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={offerBlocked}
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Revised ({r.revisedQuantity})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Reject Revision
                      </button>
                    </div>
                  )}

                  {canCancelRequest && !canDecideProviderResponse && !canDecideRevision && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'CANCEL'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel Request
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {myGoodsReqs.map((r) => {
            const offer = state.goodsDonations.find((g) => g.id === r.goodsDonationId);
            if (!offer) return null;
            const canDecideProviderResponse =
              r.initiatedBy === 'PROVIDER' && r.status === 'PENDING';
            const canDecideRevision = r.status === 'REVISION_PROPOSED';
            const hasGoodsHandoverStarted = state.goodsHandovers.some(
              (h) => h.goodsDonationRequestId === r.id,
            );
            const canCancelRequest =
              r.status === 'PENDING' ||
              r.status === 'REVISION_PROPOSED' ||
              (r.status === 'ACCEPTED' && !hasGoodsHandoverStarted);

            return (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-navy-900">{offer.itemName}</span>
                      <StatusBadge status={r.status} />
                      <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] font-medium text-[#46524E]">
                        Initiated by: {r.initiatedBy}
                      </span>
                    </div>
                    <p className="text-xs text-[#64716D]">
                      Provider: <strong>{getProviderName(offer.providerOrganisationId)}</strong> •{' '}
                      Proposed: <strong>{r.proposedQuantity} {offer.quantityUnit}</strong>
                      {r.revisedQuantity !== null && ` • Revised: ${r.revisedQuantity}`}
                      {r.agreedQuantity !== null && ` • Agreed: ${r.agreedQuantity}`}
                    </p>
                  </div>

                  {canDecideProviderResponse && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Offer
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  )}

                  {canDecideRevision && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Revised ({r.revisedQuantity})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  )}

                  {canCancelRequest && !canDecideProviderResponse && !canDecideRevision && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runAsyncAction(() =>
                            pagirvuApiService.decideRequest(r.id, 'NGO', 'CANCEL'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel Request
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
