import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { formatQuantityUnit, getEffectiveFoodStatus } from '../../utils/format';

export const NgoRequestsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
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
        title={tr('Donation Requests & Provider Responses', 'நன்கொடை கோரிக்கைகள் & Provider பதில்கள்')}
        description={tr(
          'Accept or reject provider responses to your requirements, or accept/reject revised quantity proposals.',
          'உங்கள் தேவைகளுக்கு Provider அளித்த பதில்கள் அல்லது திருத்திய அளவு பரிந்துரைகளை ஏற்கவும் அல்லது நிராகரிக்கவும்.',
        )}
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
          {tr('Food Requests', 'உணவு கோரிக்கைகள்')} ({myFoodReqs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('GOODS')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'GOODS' ? 'bg-[#126B43] text-white' : 'border border-[#E5E9E6] bg-white'
          }`}
        >
          {tr('Goods Requests', 'பொருட்கள் கோரிக்கைகள்')} ({myGoodsReqs.length})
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
            const unitLabel = formatQuantityUnit(offer.quantityUnit, language);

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
                        {tr('Initiated by:', 'தொடங்கியவர்:')}{' '}
                        {r.initiatedBy === 'NGO' ? 'Trust / NGO' : 'Provider'}
                      </span>
                    </div>
                    <p className="text-xs text-[#64716D]">
                      Provider: <strong>{getProviderName(offer.providerOrganisationId)}</strong> •{' '}
                      {tr('Proposed:', 'கோரியது:')} <strong>{r.proposedQuantity} {unitLabel}</strong>
                      {r.revisedQuantity !== null && (
                        <>
                          {' '}
                          • {tr('Provider Proposed Revised Qty:', 'Provider பரிந்துரைத்த திருத்திய அளவு:')}{' '}
                          <strong className="text-amber-700">
                            {r.revisedQuantity} {unitLabel}
                          </strong>
                        </>
                      )}
                      {r.agreedQuantity !== null && (
                        <>
                          {' '}
                          • {tr('Agreed Allocation:', 'ஒப்புக்கொண்ட அளவு:')}{' '}
                          <strong className="text-emerald-700">
                            {r.agreedQuantity} {unitLabel}
                          </strong>
                        </>
                      )}
                    </p>
                    {r.decisionNote && (
                      <p className="text-xs text-[#64716D]">
                        {tr('Note:', 'குறிப்பு:')} {r.decisionNote}
                      </p>
                    )}
                    {offerBlocked && (canDecideProviderResponse || canDecideRevision) && (
                      <p className="text-xs font-medium text-rose-700">
                        {tr(
                          `This food listing is ${effectiveOfferStatus.toLowerCase()} — acceptance is disabled.`,
                          `இந்த உணவுப் பட்டியல் ${effectiveOfferStatus === 'EXPIRED' ? 'காலாவதியாகிவிட்டது' : 'மூடப்பட்டுவிட்டது'} — ஏற்பது முடக்கப்பட்டுள்ளது.`,
                        )}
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
                        title={tr('Food Location & Distance Before Accepting', 'ஏற்பதற்கு முன் உணவு இடம் & தூரம்')}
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
                        <Check className="h-3.5 w-3.5" /> {tr('Accept Offer', 'வழங்கலை ஏற்றுக்கொள்')}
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
                        <X className="h-3.5 w-3.5" /> {tr('Decline', 'மறுத்துவிடு')}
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
                        <Check className="h-3.5 w-3.5" /> {tr('Accept Revised', 'திருத்தியதை ஏற்றுக்கொள்')} ({r.revisedQuantity})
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
                        <X className="h-3.5 w-3.5" /> {tr('Reject Revision', 'திருத்தத்தை நிராகரி')}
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
                        <X className="h-3.5 w-3.5" /> {tr('Cancel Request', 'கோரிக்கையை ரத்து செய்')}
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
            const unitLabel = formatQuantityUnit(offer.quantityUnit, language);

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
                        {tr('Initiated by:', 'தொடங்கியவர்:')}{' '}
                        {r.initiatedBy === 'NGO' ? 'Trust / NGO' : 'Provider'}
                      </span>
                    </div>
                    <p className="text-xs text-[#64716D]">
                      Provider: <strong>{getProviderName(offer.providerOrganisationId)}</strong> •{' '}
                      {tr('Proposed:', 'கோரியது:')} <strong>{r.proposedQuantity} {unitLabel}</strong>
                      {r.revisedQuantity !== null && ` • ${tr('Revised:', 'திருத்தியது:')} ${r.revisedQuantity}`}
                      {r.agreedQuantity !== null && ` • ${tr('Agreed:', 'ஒப்புக்கொண்டது:')} ${r.agreedQuantity}`}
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
                        <Check className="h-3.5 w-3.5" /> {tr('Accept Offer', 'வழங்கலை ஏற்றுக்கொள்')}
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
                        <X className="h-3.5 w-3.5" /> {tr('Decline', 'மறுத்துவிடு')}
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
                        <Check className="h-3.5 w-3.5" /> {tr('Accept Revised', 'திருத்தியதை ஏற்றுக்கொள்')} ({r.revisedQuantity})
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
                        <X className="h-3.5 w-3.5" /> {tr('Reject', 'நிராகரி')}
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
                        <X className="h-3.5 w-3.5" /> {tr('Cancel Request', 'கோரிக்கையை ரத்து செய்')}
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
