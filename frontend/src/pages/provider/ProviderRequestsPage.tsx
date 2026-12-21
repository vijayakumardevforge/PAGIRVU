import React, { useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import {
  blockInvalidIntegerKeys,
  formatQuantityUnit,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
  NumericInputValue,
  parseNumericInput,
} from '../../utils/format';

export const ProviderRequestsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, isSyncing, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [tab, setTab] = useState<'FOOD' | 'GOODS'>('FOOD');
  const [processingReqId, setProcessingReqId] = useState<string | null>(null);
  const [revTarget, setRevTarget] = useState<{
    category: 'FOOD' | 'GOODS';
    id: string;
    title: string;
    unit: string;
    max: number;
    currentProposed: number;
  } | null>(null);
  const [revisedQty, setRevisedQty] = useState<NumericInputValue>(1);
  const [revNote, setRevNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const myFoodOffers = state.foodDonations.filter(
    (f) => f.providerOrganisationId === currentOrganisation.id,
  );
  const myFoodIds = new Set(myFoodOffers.map((f) => f.id));
  const foodReqs = state.foodDonationRequests.filter((r) => myFoodIds.has(r.foodDonationId));

  const myGoodsOffers = state.goodsDonations.filter(
    (g) => g.providerOrganisationId === currentOrganisation.id,
  );
  const myGoodsIds = new Set(myGoodsOffers.map((g) => g.id));
  const goodsReqs = state.goodsDonationRequests.filter((r) => myGoodsIds.has(r.goodsDonationId));

  const getNgoOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getNgoName = (id: string) => getNgoOrg(id)?.name ?? id;

  const handleDecision = async (reqId: string, action: 'ACCEPT' | 'REJECT') => {
    setProcessingReqId(reqId);
    try {
      await runAsyncAction(() => pagirvuApiService.decideRequest(reqId, 'PROVIDER', action));
    } finally {
      setProcessingReqId(null);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTarget || typeof revisedQty !== 'number' || revisedQty < 1) return;
    setProcessingReqId(revTarget.id);
    try {
      const ok = await runAsyncAction(() =>
        pagirvuApiService.decideRequest(
          revTarget.id,
          'PROVIDER',
          'PROPOSE_REVISION',
          revisedQty,
          revNote,
        ),
      );
      if (ok) {
        setRevTarget(null);
        setRevNote('');
      }
    } finally {
      setProcessingReqId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Donation Requests & Proposals', 'நன்கொடை கோரிக்கைகள் & பரிந்துரைகள்')}
        description={tr(
          'Accept, reject, or propose a revised quantity on NGO requests; track your responses to NGO requirements.',
          'NGO கோரிக்கைகளை ஏற்கவும், நிராகரிக்கவும் அல்லது மாற்றிய அளவைப் பரிந்துரைக்கவும்; NGO தேவைகளுக்கு நீங்கள் அளித்த பதில்களைக் கண்காணிக்கவும்.',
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
          {tr('Food Requests', 'உணவு கோரிக்கைகள்')} ({foodReqs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('GOODS')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'GOODS' ? 'bg-[#126B43] text-white' : 'border border-[#E5E9E6] bg-white'
          }`}
        >
          {tr('Goods Requests', 'பொருட்கள் கோரிக்கைகள்')} ({goodsReqs.length})
        </button>
      </div>

      {tab === 'FOOD' ? (
        <div className="space-y-4">
          {foodReqs.map((r) => {
            const offer = myFoodOffers.find((f) => f.id === r.foodDonationId);
            if (!offer) return null;
            const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
            const effectiveOfferStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
            const offerBlocked =
              effectiveOfferStatus === 'EXPIRED' || effectiveOfferStatus === 'CLOSED';
            const isNgoInitiatedPending = r.initiatedBy === 'NGO' && r.status === 'PENDING';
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
                      NGO: <strong>{getNgoName(r.ngoOrganisationId)}</strong> •{' '}
                      {tr('Proposed:', 'கோரிய அளவு:')}{' '}
                      <strong>
                        {r.proposedQuantity} {unitLabel}
                      </strong>
                      {r.revisedQuantity !== null && (
                        <>
                          {' '}
                          • {tr('Revised Proposal:', 'திருத்திய பரிந்துரை:')}{' '}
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
                    {offerBlocked && isNgoInitiatedPending && (
                      <p className="text-xs font-medium text-rose-700">
                        {tr(
                          `This food listing is ${effectiveOfferStatus.toLowerCase()} — acceptance and quantity revision are disabled.`,
                          `இந்த உணவுப் பட்டியல் ${effectiveOfferStatus === 'EXPIRED' ? 'காலாவதியாகிவிட்டது' : 'மூடப்பட்டுவிட்டது'} — ஒப்புதல் மற்றும் அளவு திருத்தம் முடக்கப்பட்டுள்ளது.`,
                        )}
                      </p>
                    )}
                    {r.status === 'REVISION_PROPOSED' && (
                      <p className="text-xs font-medium text-amber-800">
                        {tr(
                          `Awaiting NGO acceptance of revised quantity (${r.revisedQuantity} ${unitLabel}).`,
                          `திருத்தப்பட்ட அளவை (${r.revisedQuantity} ${unitLabel}) NGO ஏற்க காத்திருக்கிறது.`,
                        )}
                      </p>
                    )}
                    {r.initiatedBy === 'PROVIDER' && r.status === 'PENDING' && (
                      <p className="text-xs text-[#64716D]">
                        {tr(
                          'Provider response awaiting NGO approval.',
                          'Provider பதில் NGO ஒப்புதலுக்காகக் காத்திருக்கிறது.',
                        )}
                      </p>
                    )}
                    <div className="pt-2">
                      <FoodDistanceInfoCard
                        compact
                        providerName={currentOrganisation.name}
                        providerDistrict={offer.district ?? currentOrganisation.city}
                        providerLocation={offer.location}
                        providerLatitude={offer.latitude ?? currentOrganisation.latitude ?? null}
                        providerLongitude={offer.longitude ?? currentOrganisation.longitude ?? null}
                        ngoName={getNgoName(r.ngoOrganisationId)}
                        ngoDistrict={getNgoOrg(r.ngoOrganisationId)?.city}
                        ngoLatitude={getNgoOrg(r.ngoOrganisationId)?.latitude ?? null}
                        ngoLongitude={getNgoOrg(r.ngoOrganisationId)?.longitude ?? null}
                        allowCrossDistrict={Boolean(offer.allowCrossDistrict)}
                        maxTransportDistanceKm={offer.maxTransportDistanceKm ?? null}
                      />
                    </div>
                  </div>

                  {isNgoInitiatedPending && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={offerBlocked || processingReqId === r.id || isSyncing}
                        onClick={() => void handleDecision(r.id, 'ACCEPT')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0E5837] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {processingReqId === r.id
                          ? tr('Processing...', 'செயலாக்கப்படுகிறது...')
                          : tr('Accept', 'ஏற்றுக்கொள்')}
                      </button>
                      <button
                        type="button"
                        disabled={offerBlocked || processingReqId === r.id || isSyncing}
                        onClick={() => {
                          setRevTarget({
                            category: 'FOOD',
                            id: r.id,
                            title: offer.foodName,
                            unit: offer.quantityUnit,
                            max: remaining,
                            currentProposed: r.proposedQuantity,
                          });
                          setRevisedQty(Math.min(r.proposedQuantity, remaining));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />{' '}
                        {tr('Propose Revised Qty', 'திருத்திய அளவு பரிந்துரை')}
                      </button>
                      <button
                        type="button"
                        disabled={processingReqId === r.id || isSyncing}
                        onClick={() => void handleDecision(r.id, 'REJECT')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" /> {tr('Reject', 'நிராகரி')}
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
          {goodsReqs.map((r) => {
            const offer = myGoodsOffers.find((g) => g.id === r.goodsDonationId);
            if (!offer) return null;
            const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
            const isNgoInitiatedPending = r.initiatedBy === 'NGO' && r.status === 'PENDING';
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
                      NGO: <strong>{getNgoName(r.ngoOrganisationId)}</strong> •{' '}
                      {tr('Proposed:', 'கோரிய அளவு:')}{' '}
                      <strong>
                        {r.proposedQuantity} {unitLabel}
                      </strong>
                      {r.revisedQuantity !== null &&
                        ` • ${tr('Revised:', 'திருத்தியது:')} ${r.revisedQuantity}`}
                      {r.agreedQuantity !== null &&
                        ` • ${tr('Agreed:', 'ஒப்புக்கொண்டது:')} ${r.agreedQuantity}`}
                    </p>
                  </div>

                  {isNgoInitiatedPending && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={processingReqId === r.id || isSyncing}
                        onClick={() => void handleDecision(r.id, 'ACCEPT')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {processingReqId === r.id
                          ? tr('Processing...', 'செயலாக்கப்படுகிறது...')
                          : tr('Accept', 'ஏற்றுக்கொள்')}
                      </button>
                      <button
                        type="button"
                        disabled={processingReqId === r.id || isSyncing}
                        onClick={() => {
                          setRevTarget({
                            category: 'GOODS',
                            id: r.id,
                            title: offer.itemName,
                            unit: offer.quantityUnit,
                            max: remaining,
                            currentProposed: r.proposedQuantity,
                          });
                          setRevisedQty(Math.min(r.proposedQuantity, remaining));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />{' '}
                        {tr('Propose Revised Qty', 'திருத்திய அளவு பரிந்துரை')}
                      </button>
                      <button
                        type="button"
                        disabled={processingReqId === r.id || isSyncing}
                        onClick={() => void handleDecision(r.id, 'REJECT')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" /> {tr('Reject', 'நிராகரி')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(revTarget)}
        onClose={() => setRevTarget(null)}
        title={tr(
          `Propose Revised Quantity – ${revTarget?.title}`,
          `திருத்திய அளவைப் பரிந்துரை – ${revTarget?.title}`,
        )}
        subtitle={tr(
          `Moves request to REVISION_PROPOSED until NGO accepts (Available: ${revTarget?.max} ${revTarget ? formatQuantityUnit(revTarget.unit, language) : ''}).`,
          `NGO ஏற்கும் வரை கோரிக்கை REVISION_PROPOSED நிலைக்குச் செல்லும் (கிடைப்பது: ${revTarget?.max} ${revTarget ? formatQuantityUnit(revTarget.unit, language) : ''}).`,
        )}
        maxWidth="md"
      >
        <form onSubmit={handleRevisionSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Revised Quantity', 'திருத்திய அளவு')} (
              {revTarget ? formatQuantityUnit(revTarget.unit, language) : ''}) *
            </label>
            <input
              type="number"
              min={1}
              max={revTarget?.max ?? 1}
              required
              value={revisedQty}
              onKeyDown={blockInvalidIntegerKeys}
              onChange={(e) =>
                setRevisedQty(parseNumericInput(e.target.value, { max: revTarget?.max ?? 100000 }))
              }
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Reason / Note *', 'காரணம் / குறிப்பு *')}
            </label>
            <textarea
              rows={2}
              required
              value={revNote}
              onChange={(e) => setRevNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder={tr(
                'Explain partial allocation or schedule constraint...',
                'பகுதி ஒதுக்கீடு அல்லது நேர வரம்பை விளக்கவும்...',
              )}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevTarget(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              {tr('Send Revision Proposal', 'திருத்தப் பரிந்துரையை அனுப்பு')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
