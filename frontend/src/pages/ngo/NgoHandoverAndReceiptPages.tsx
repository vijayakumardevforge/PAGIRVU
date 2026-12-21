import React, { useState } from 'react';
import { ArrowDownToLine, Check, ClipboardCheck, Truck, X } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import {
  blockInvalidIntegerKeys,
  formatDateTime,
  formatQuantityUnit,
  getEffectiveFoodStatus,
  getFoodSentForRequest,
  getGoodsSentForRequest,
  NumericInputValue,
  parseNumericInput,
} from '../../utils/format';

export const NgoIncomingDonationsPage: React.FC = () => {
  const { state, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  if (!currentOrganisation) return null;

  const isActionableOffer = (initiatedBy: string, status: string) =>
    status === 'REVISION_PROPOSED' || (initiatedBy === 'PROVIDER' && status === 'PENDING');

  const pendingFoodOffers = state.foodDonationRequests
    .filter(
      (r) =>
        r.ngoOrganisationId === currentOrganisation.id &&
        isActionableOffer(r.initiatedBy, r.status),
    )
    .flatMap((r) => {
      const offer = state.foodDonations.find((f) => f.id === r.foodDonationId);
      if (!offer) return [];
      const req = r.foodRequirementId
        ? state.foodRequirements.find((rq) => rq.id === r.foodRequirementId)
        : undefined;
      const effectiveOfferStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
      return [
        {
          id: r.id,
          category: 'FOOD' as const,
          status: r.status,
          initiatedBy: r.initiatedBy,
          title: offer.foodName,
          requirementTitle: req?.title ?? null,
          provider: state.organisations.find((o) => o.id === offer.providerOrganisationId),
          proposedQuantity: r.proposedQuantity,
          revisedQuantity: r.revisedQuantity,
          quantityUnit: offer.quantityUnit,
          decisionNote: r.decisionNote,
          effectiveOfferStatus,
          offerBlocked:
            effectiveOfferStatus === 'EXPIRED' || effectiveOfferStatus === 'CLOSED',
          foodMeta: {
            district: offer.district,
            location: offer.location,
            latitude: offer.latitude ?? null,
            longitude: offer.longitude ?? null,
            allowCrossDistrict: Boolean(offer.allowCrossDistrict),
            maxTransportDistanceKm: offer.maxTransportDistanceKm ?? null,
          },
        },
      ];
    });

  const pendingGoodsOffers = state.goodsDonationRequests
    .filter(
      (r) =>
        r.ngoOrganisationId === currentOrganisation.id &&
        isActionableOffer(r.initiatedBy, r.status),
    )
    .flatMap((r) => {
      const offer = state.goodsDonations.find((g) => g.id === r.goodsDonationId);
      if (!offer) return [];
      const req = r.goodsRequirementId
        ? state.goodsRequirements.find((rq) => rq.id === r.goodsRequirementId)
        : undefined;
      return [
        {
          id: r.id,
          category: 'GOODS' as const,
          status: r.status,
          initiatedBy: r.initiatedBy,
          title: offer.itemName,
          requirementTitle: req?.itemName ?? null,
          provider: state.organisations.find((o) => o.id === offer.providerOrganisationId),
          proposedQuantity: r.proposedQuantity,
          revisedQuantity: r.revisedQuantity,
          quantityUnit: offer.quantityUnit,
          decisionNote: r.decisionNote,
          effectiveOfferStatus: offer.status,
          offerBlocked: offer.status === 'CLOSED',
          foodMeta: null,
        },
      ];
    });

  const pendingOffers = [...pendingFoodOffers, ...pendingGoodsOffers];

  const acceptedFood = state.foodDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED',
  );
  const acceptedGoods = state.goodsDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED',
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Incoming Offers & Accepted Donations', 'வரும் வழங்கல்கள் & ஏற்றுக்கொண்ட நன்கொடைகள்')}
        description={tr(
          'Review provider offers sent for your published requirements, accept or decline proposed quantities, and track confirmed allocations.',
          'நீங்கள் வெளியிட்ட தேவைகளுக்காக Providers அனுப்பிய வழங்கல்களைப் பரிசீலித்து, பரிந்துரைக்கப்பட்ட அளவுகளை ஏற்கவும் அல்லது மறுக்கவும்.',
        )}
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          {tr('Pending Provider Offers & Proposals', 'நிலுவையில் உள்ள Provider வழங்கல்கள் & பரிந்துரைகள்')} ({pendingOffers.length})
        </h2>

        {pendingOffers.length === 0 ? (
          <EmptyState
            icon={ArrowDownToLine}
            title={tr('No pending incoming offers', 'நிலுவையில் உள்ள வழங்கல்கள் எதுவும் இல்லை')}
            description={tr(
              'When a verified provider responds to one of your Food or Goods requirements or proposes a revised quantity, it will appear here for you to accept or decline.',
              'சரிபார்க்கப்பட்ட Provider உங்கள் உணவு அல்லது பொருட்கள் தேவைக்கு பதிலளிக்கும்போது அல்லது திருத்திய அளவைப் பரிந்துரைக்கும்போது இங்கே தோன்றும்.',
            )}
          />
        ) : (
          pendingOffers.map((item) => {
            const unitLabel = formatQuantityUnit(item.quantityUnit, language);
            return (
            <div
              key={item.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-navy-900">{item.title}</span>
                    <StatusBadge status={item.status} />
                    {item.offerBlocked && <StatusBadge status={item.effectiveOfferStatus} />}
                    <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] font-medium text-[#46524E]">
                      {item.category === 'FOOD' ? tr('FOOD', 'உணவு') : tr('GOODS', 'பொருட்கள்')} •{' '}
                      {tr('Initiated by', 'தொடங்கியவர்')}{' '}
                      {item.initiatedBy === 'NGO' ? 'Trust / NGO' : 'Provider'}
                    </span>
                  </div>
                  {item.requirementTitle && (
                    <p className="text-xs font-medium text-forest-800">
                      {tr('For Requirement:', 'தேவைக்கு:')} {item.requirementTitle}
                    </p>
                  )}
                  <p className="text-xs text-[#64716D]">
                    Provider:{' '}
                    <strong>{item.provider?.name ?? tr('Verified Provider', 'சரிபார்க்கப்பட்ட Provider')}</strong>
                    {item.provider
                      ? ` (${item.provider.contactPerson} • ${item.provider.contactPhone})`
                      : ''}{' '}
                    • {tr('Proposed:', 'வழங்குவது:')}{' '}
                    <strong>
                      {item.proposedQuantity} {unitLabel}
                    </strong>
                    {item.revisedQuantity !== null && (
                      <>
                        {' '}
                        • {tr('Revised Qty:', 'திருத்திய அளவு:')}{' '}
                        <strong className="text-amber-700">
                          {item.revisedQuantity} {unitLabel}
                        </strong>
                      </>
                    )}
                  </p>
                  {item.decisionNote && (
                    <p className="text-xs text-[#64716D]">
                      {tr('Note:', 'குறிப்பு:')} {item.decisionNote}
                    </p>
                  )}
                  {item.offerBlocked && (
                    <p className="text-xs font-medium text-rose-700">
                      {tr(
                        `This listing is ${item.effectiveOfferStatus.toLowerCase()} — acceptance is disabled.`,
                        `இந்தப் பட்டியல் ${item.effectiveOfferStatus === 'EXPIRED' ? 'காலாவதியாகிவிட்டது' : 'மூடப்பட்டுவிட்டது'} — ஏற்பது முடக்கப்பட்டுள்ளது.`,
                      )}
                    </p>
                  )}
                  {item.foodMeta && (
                    <div className="pt-2">
                      <FoodDistanceInfoCard
                        compact
                        providerName={item.provider?.name ?? tr('Verified Provider', 'சரிபார்க்கப்பட்ட Provider')}
                        providerDistrict={item.foodMeta.district ?? item.provider?.city}
                        providerLocation={item.foodMeta.location}
                        providerLatitude={item.foodMeta.latitude ?? item.provider?.latitude ?? null}
                        providerLongitude={item.foodMeta.longitude ?? item.provider?.longitude ?? null}
                        ngoName={currentOrganisation.name}
                        ngoDistrict={currentOrganisation.city}
                        ngoLatitude={currentOrganisation.latitude ?? null}
                        ngoLongitude={currentOrganisation.longitude ?? null}
                        allowCrossDistrict={item.foodMeta.allowCrossDistrict}
                        maxTransportDistanceKm={item.foodMeta.maxTransportDistanceKm}
                        title={tr('Food Location & Distance Before Accepting', 'ஏற்பதற்கு முன் உணவு இடம் & தூரம்')}
                      />
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={item.offerBlocked}
                    onClick={() =>
                      void runAsyncAction(() =>
                        pagirvuApiService.decideRequest(item.id, 'NGO', 'ACCEPT'),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />{' '}
                    {item.status === 'REVISION_PROPOSED' && item.revisedQuantity !== null
                      ? `${tr('Accept Revised', 'திருத்தியதை ஏற்றுக்கொள்')} (${item.revisedQuantity})`
                      : tr('Accept Offer', 'வழங்கலை ஏற்றுக்கொள்')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void runAsyncAction(() =>
                        pagirvuApiService.decideRequest(item.id, 'NGO', 'REJECT'),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                  >
                    <X className="h-3.5 w-3.5" /> {tr('Decline', 'மறுத்துவிடு')}
                  </button>
                </div>
              </div>
            </div>
            );
          })
        )}

        <h2 className="pt-3 text-base font-semibold text-navy-900">
          {tr('Accepted Food Allocations', 'ஏற்றுக்கொள்ளப்பட்ட உணவு ஒதுக்கீடுகள்')} ({acceptedFood.length})
        </h2>
        {acceptedFood.length === 0 ? (
          <p className="rounded-lg border border-[#E5E9E6] bg-white px-4 py-3 text-xs text-[#64716D]">
            {tr('No accepted food allocations yet.', 'இன்னும் ஏற்றுக்கொள்ளப்பட்ட உணவு ஒதுக்கீடுகள் இல்லை.')}
          </p>
        ) : (
          acceptedFood.map((r) => {
            const offer = state.foodDonations.find((f) => f.id === r.foodDonationId);
            if (!offer) return null;
            const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
            const sent = getFoodSentForRequest(r.id, state.foodHandovers);
            const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
            return (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-navy-900">{offer.foodName}</p>
                  <p className="text-[#64716D]">
                    Provider: <strong>{provider?.name ?? tr('Verified Provider', 'சரிபார்க்கப்பட்ட Provider')}</strong>
                    {provider ? ` (${provider.contactPerson} • ${provider.contactPhone})` : ''}
                  </p>
                  <p className="text-[#64716D]">
                    {tr('Agreed Quantity:', 'ஒப்புக்கொண்ட அளவு:')}{' '}
                    <strong className="text-forest-800">
                      {r.agreedQuantity} {unitLabel}
                    </strong>{' '}
                    • {tr('Dispatched in Batches:', 'தொகுப்புகளில் அனுப்பியது:')} <strong>{sent}</strong>
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            );
          })
        )}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          {tr('Accepted Goods Allocations', 'ஏற்றுக்கொள்ளப்பட்ட பொருட்கள் ஒதுக்கீடுகள்')} ({acceptedGoods.length})
        </h2>
        {acceptedGoods.length === 0 ? (
          <p className="rounded-lg border border-[#E5E9E6] bg-white px-4 py-3 text-xs text-[#64716D]">
            {tr('No accepted goods allocations yet.', 'இன்னும் ஏற்றுக்கொள்ளப்பட்ட பொருட்கள் ஒதுக்கீடுகள் இல்லை.')}
          </p>
        ) : (
          acceptedGoods.map((r) => {
            const offer = state.goodsDonations.find((g) => g.id === r.goodsDonationId);
            if (!offer) return null;
            const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
            const sent = getGoodsSentForRequest(r.id, state.goodsHandovers);
            const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
            return (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-navy-900">{offer.itemName}</p>
                  <p className="text-[#64716D]">
                    Provider: <strong>{provider?.name ?? tr('Verified Provider', 'சரிபார்க்கப்பட்ட Provider')}</strong>
                    {provider ? ` (${provider.contactPerson} • ${provider.contactPhone})` : ''}
                  </p>
                  <p className="text-[#64716D]">
                    {tr('Agreed Quantity:', 'ஒப்புக்கொண்ட அளவு:')}{' '}
                    <strong className="text-forest-800">
                      {r.agreedQuantity} {unitLabel}
                    </strong>{' '}
                    • {tr('Dispatched:', 'அனுப்பியது:')} <strong>{sent}</strong>
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const NgoHandoverConfirmationPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [confirmTarget, setConfirmTarget] = useState<{
    category: 'FOOD' | 'GOODS';
    id: string;
    title: string;
    batchLabel: string;
    quantitySent: number;
    unit: string;
  } | null>(null);
  const [qtyReceived, setQtyReceived] = useState<NumericInputValue>(0);
  const [conditionNote, setConditionNote] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const myFoodReqIds = new Set(
    state.foodDonationRequests
      .filter((r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED')
      .map((r) => r.id),
  );
  const myFoodBatches = state.foodHandovers.filter((h) =>
    myFoodReqIds.has(h.foodDonationRequestId),
  );

  const myGoodsReqIds = new Set(
    state.goodsDonationRequests
      .filter((r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED')
      .map((r) => r.id),
  );
  const myGoodsBatches = state.goodsHandovers.filter((h) =>
    myGoodsReqIds.has(h.goodsDonationRequestId),
  );

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmTarget || typeof qtyReceived !== 'number' || qtyReceived < 0) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.confirmHandoverReceipt(confirmTarget.id, {
        quantityReceived: qtyReceived,
        conditionNote,
        discrepancyFlagged: qtyReceived < confirmTarget.quantitySent,
        discrepancyResolutionNote: resolutionNote || undefined,
      }),
    );
    if (ok) {
      setConfirmTarget(null);
      setConditionNote('');
      setResolutionNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Handover Receipt Confirmation', 'ஒப்படைப்பு ரசீது உறுதிப்படுத்தல்')}
        description={tr(
          'Confirm actual quantity and condition received for each provider-marked delivery batch. Partial receipts and discrepancies are automatically flagged.',
          'Provider அனுப்பிய ஒவ்வொரு தொகுப்பிலும் உண்மையில் பெற்ற அளவையும் நிலையையும் உறுதிப்படுத்தவும். குறைவான அளவு மற்றும் முரண்பாடுகள் தானாகக் குறிக்கப்படும்.',
        )}
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          {tr('Food Handover Batches', 'உணவு ஒப்படைப்பு தொகுப்புகள்')} ({myFoodBatches.length})
        </h2>
        {myFoodBatches.map((b) => {
          const req = state.foodDonationRequests.find((r) => r.id === b.foodDonationRequestId);
          const offer = req
            ? state.foodDonations.find((f) => f.id === req.foodDonationId)
            : undefined;
          if (!req || !offer) return null;
          const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
          const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
          return (
            <div
              key={b.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Truck className="h-4 w-4 text-forest-800" />
                  <span className="text-sm font-bold text-navy-900">
                    {offer.foodName} — {b.batchLabel}
                  </span>
                  <StatusBadge status={b.confirmationStatus} />
                </div>
                <p className="text-[#64716D]">
                  {tr('From:', 'அனுப்புநர்:')}{' '}
                  <strong>{provider?.name ?? tr('Verified Provider', 'சரிபார்க்கப்பட்ட Provider')}</strong> •{' '}
                  {tr('Sent:', 'அனுப்பியது:')}{' '}
                  <strong>
                    {b.quantitySent} {unitLabel}
                  </strong>{' '}
                  • {tr('Marked Handed Over:', 'ஒப்படைத்த நேரம்:')}{' '}
                  {formatDateTime(b.providerMarkedAt)}
                </p>
                {b.quantityReceived !== null && (
                  <p className="text-emerald-800 font-medium">
                    {tr('Confirmed Received:', 'உறுதிப்படுத்தப்பட்ட அளவு:')}{' '}
                    {b.quantityReceived} / {b.quantitySent} {unitLabel} •{' '}
                    {tr('Condition:', 'நிலை:')} {b.conditionNote}
                  </p>
                )}
              </div>

              {b.confirmationStatus === 'HANDED_OVER' && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmTarget({
                      category: 'FOOD',
                      id: b.id,
                      title: offer.foodName,
                      batchLabel: b.batchLabel,
                      quantitySent: b.quantitySent,
                      unit: offer.quantityUnit,
                    });
                    setQtyReceived(b.quantitySent);
                    setConditionNote(
                      tr(
                        'Food arrived warm in sealed containers and intact.',
                        'உணவு சூடாகவும் சுத்தமாகவும் மூடிய பாத்திரங்களில் பெறப்பட்டது.',
                      ),
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                >
                  <ClipboardCheck className="h-4 w-4" /> {tr('Confirm Receipt', 'ரசீதை உறுதிசெய்')}
                </button>
              )}
            </div>
          );
        })}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          {tr('Goods Handover Batches', 'பொருட்கள் ஒப்படைப்பு தொகுப்புகள்')} ({myGoodsBatches.length})
        </h2>
        {myGoodsBatches.map((b) => {
          const req = state.goodsDonationRequests.find((r) => r.id === b.goodsDonationRequestId);
          const offer = req
            ? state.goodsDonations.find((g) => g.id === req.goodsDonationId)
            : undefined;
          if (!req || !offer) return null;
          const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
          const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
          return (
            <div
              key={b.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-navy-900">
                    {offer.itemName} — {b.batchLabel}
                  </span>
                  <StatusBadge status={b.confirmationStatus} />
                </div>
                <p className="text-[#64716D]">
                  {tr('From:', 'அனுப்புநர்:')}{' '}
                  <strong>{provider?.name ?? tr('Verified Provider', 'சரிபார்க்கப்பட்ட Provider')}</strong> •{' '}
                  {tr('Sent:', 'அனுப்பியது:')}{' '}
                  <strong>
                    {b.quantitySent} {unitLabel}
                  </strong>
                </p>
                {b.quantityReceived !== null && (
                  <p className="text-[#46524E]">
                    {tr('Confirmed Received:', 'உறுதிப்படுத்தப்பட்ட அளவு:')}{' '}
                    <strong>{b.quantityReceived}</strong> / {b.quantitySent} •{' '}
                    {tr('Note:', 'குறிப்பு:')} {b.conditionNote}
                  </p>
                )}
              </div>

              {b.confirmationStatus === 'HANDED_OVER' && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmTarget({
                      category: 'GOODS',
                      id: b.id,
                      title: offer.itemName,
                      batchLabel: b.batchLabel,
                      quantitySent: b.quantitySent,
                      unit: offer.quantityUnit,
                    });
                    setQtyReceived(b.quantitySent);
                    setConditionNote(
                      tr(
                        'Items received in clean, usable condition.',
                        'பொருட்கள் சுத்தமாகவும் பயன்படுத்தக்கூடிய நிலையிலும் பெறப்பட்டன.',
                      ),
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                >
                  <ClipboardCheck className="h-4 w-4" />{' '}
                  {tr('Confirm Receipt & Condition', 'ரசீது & நிலையை உறுதிசெய்')}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={tr(
          `Confirm Receipt – ${confirmTarget?.title}`,
          `ரசீதை உறுதிசெய் – ${confirmTarget?.title}`,
        )}
        subtitle={`${confirmTarget?.batchLabel} • ${tr('Provider Sent:', 'Provider அனுப்பியது:')} ${confirmTarget?.quantitySent} ${confirmTarget ? formatQuantityUnit(confirmTarget.unit, language) : ''}`}
        maxWidth="md"
      >
        {confirmTarget && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr(
                  `Actual Quantity Received (Max ${confirmTarget.quantitySent} ${formatQuantityUnit(confirmTarget.unit, language)}) *`,
                  `உண்மையில் பெற்ற அளவு (அதிகபட்சம் ${confirmTarget.quantitySent} ${formatQuantityUnit(confirmTarget.unit, language)}) *`,
                )}
              </label>
              <input
                type="number"
                min={0}
                max={confirmTarget.quantitySent}
                required
                value={qtyReceived}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setQtyReceived(
                    parseNumericInput(e.target.value, {
                      allowZero: true,
                      max: confirmTarget.quantitySent,
                    }),
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
              {typeof qtyReceived === 'number' && qtyReceived < confirmTarget.quantitySent && (
                <p className="mt-1 text-xs font-medium text-amber-800">
                  {tr(
                    `Partial receipt detected (${qtyReceived}/${confirmTarget.quantitySent}). Discrepancy will be flagged automatically.`,
                    `பகுதி அளவு மட்டுமே பெறப்பட்டுள்ளது (${qtyReceived}/${confirmTarget.quantitySent}). முரண்பாடு தானாகக் குறிக்கப்படும்.`,
                  )}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Condition & Receipt Note *', 'நிலை & ரசீது குறிப்பு *')}
              </label>
              <textarea
                rows={2}
                required
                value={conditionNote}
                onChange={(e) => setConditionNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            {typeof qtyReceived === 'number' && qtyReceived < confirmTarget.quantitySent && (
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Discrepancy Explanation / Resolution Note', 'முரண்பாடு விளக்கம் / தீர்வு குறிப்பு')}
                </label>
                <input
                  type="text"
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder={tr(
                    'e.g., Damaged items excluded upon inspection',
                    'எ.கா., சேதமடைந்த பொருட்கள் ஆய்வில் நீக்கப்பட்டன',
                  )}
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
              >
                {tr('Confirm Receipt', 'ரசீதை உறுதிசெய்')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
