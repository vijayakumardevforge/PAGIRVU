import React, { useState } from 'react';
import { ArrowDownToLine, Check, ClipboardCheck, Truck, X } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import {
  blockInvalidIntegerKeys,
  formatDateTime,
  getEffectiveFoodStatus,
  getFoodSentForRequest,
  getGoodsSentForRequest,
  NumericInputValue,
  parseNumericInput,
} from '../../utils/format';

export const NgoIncomingDonationsPage: React.FC = () => {
  const { state, currentOrganisation, runAsyncAction } = useDemoApp();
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
        title="Incoming Offers & Accepted Donations"
        description="Review provider offers sent for your published requirements, accept or decline proposed quantities, and track confirmed allocations."
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          Pending Provider Offers &amp; Proposals ({pendingOffers.length})
        </h2>

        {pendingOffers.length === 0 ? (
          <EmptyState
            icon={ArrowDownToLine}
            title="No pending incoming offers"
            description="When a verified provider responds to one of your Food or Goods requirements or proposes a revised quantity, it will appear here for you to accept or decline."
          />
        ) : (
          pendingOffers.map((item) => (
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
                      {item.category} • Initiated by {item.initiatedBy}
                    </span>
                  </div>
                  {item.requirementTitle && (
                    <p className="text-xs font-medium text-forest-800">
                      For Requirement: {item.requirementTitle}
                    </p>
                  )}
                  <p className="text-xs text-[#64716D]">
                    Provider:{' '}
                    <strong>{item.provider?.name ?? 'Verified Provider'}</strong>
                    {item.provider
                      ? ` (${item.provider.contactPerson} • ${item.provider.contactPhone})`
                      : ''}{' '}
                    • Proposed:{' '}
                    <strong>
                      {item.proposedQuantity} {item.quantityUnit}
                    </strong>
                    {item.revisedQuantity !== null && (
                      <>
                        {' '}
                        • Revised Qty:{' '}
                        <strong className="text-amber-700">
                          {item.revisedQuantity} {item.quantityUnit}
                        </strong>
                      </>
                    )}
                  </p>
                  {item.decisionNote && (
                    <p className="text-xs text-[#64716D]">Note: {item.decisionNote}</p>
                  )}
                  {item.offerBlocked && (
                    <p className="text-xs font-medium text-rose-700">
                      This listing is {item.effectiveOfferStatus.toLowerCase()} — acceptance is disabled.
                    </p>
                  )}
                  {item.foodMeta && (
                    <div className="pt-2">
                      <FoodDistanceInfoCard
                        compact
                        providerName={item.provider?.name ?? 'Verified Provider'}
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
                        title="Food Location & Distance Before Accepting"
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
                      ? `Accept Revised (${item.revisedQuantity})`
                      : 'Accept Offer'}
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
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        <h2 className="pt-3 text-base font-semibold text-navy-900">
          Accepted Food Allocations ({acceptedFood.length})
        </h2>
        {acceptedFood.length === 0 ? (
          <p className="rounded-lg border border-[#E5E9E6] bg-white px-4 py-3 text-xs text-[#64716D]">
            No accepted food allocations yet.
          </p>
        ) : (
          acceptedFood.map((r) => {
            const offer = state.foodDonations.find((f) => f.id === r.foodDonationId);
            if (!offer) return null;
            const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
            const sent = getFoodSentForRequest(r.id, state.foodHandovers);
            return (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-navy-900">{offer.foodName}</p>
                  <p className="text-[#64716D]">
                    Provider: <strong>{provider?.name ?? 'Verified Provider'}</strong>
                    {provider ? ` (${provider.contactPerson} • ${provider.contactPhone})` : ''}
                  </p>
                  <p className="text-[#64716D]">
                    Agreed Quantity:{' '}
                    <strong className="text-forest-800">
                      {r.agreedQuantity} {offer.quantityUnit}
                    </strong>{' '}
                    • Dispatched in Batches: <strong>{sent}</strong>
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            );
          })
        )}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          Accepted Goods Allocations ({acceptedGoods.length})
        </h2>
        {acceptedGoods.length === 0 ? (
          <p className="rounded-lg border border-[#E5E9E6] bg-white px-4 py-3 text-xs text-[#64716D]">
            No accepted goods allocations yet.
          </p>
        ) : (
          acceptedGoods.map((r) => {
            const offer = state.goodsDonations.find((g) => g.id === r.goodsDonationId);
            if (!offer) return null;
            const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
            const sent = getGoodsSentForRequest(r.id, state.goodsHandovers);
            return (
              <div
                key={r.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-navy-900">{offer.itemName}</p>
                  <p className="text-[#64716D]">
                    Provider: <strong>{provider?.name ?? 'Verified Provider'}</strong>
                    {provider ? ` (${provider.contactPerson} • ${provider.contactPhone})` : ''}
                  </p>
                  <p className="text-[#64716D]">
                    Agreed Quantity:{' '}
                    <strong className="text-forest-800">
                      {r.agreedQuantity} {offer.quantityUnit}
                    </strong>{' '}
                    • Dispatched: <strong>{sent}</strong>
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
        title="Handover Receipt Confirmation"
        description="Confirm actual quantity and condition received for each provider-marked delivery batch. Partial receipts and discrepancies are automatically flagged."
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          Food Handover Batches ({myFoodBatches.length})
        </h2>
        {myFoodBatches.map((b) => {
          const req = state.foodDonationRequests.find((r) => r.id === b.foodDonationRequestId);
          const offer = req
            ? state.foodDonations.find((f) => f.id === req.foodDonationId)
            : undefined;
          if (!req || !offer) return null;
          const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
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
                  From: <strong>{provider?.name ?? 'Verified Provider'}</strong> • Sent:{' '}
                  <strong>
                    {b.quantitySent} {offer.quantityUnit}
                  </strong>{' '}
                  • Marked Handed Over: {formatDateTime(b.providerMarkedAt)}
                </p>
                {b.quantityReceived !== null && (
                  <p className="text-emerald-800 font-medium">
                    Confirmed Received: {b.quantityReceived} / {b.quantitySent}{' '}
                    {offer.quantityUnit} • Condition: {b.conditionNote}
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
                    setConditionNote('Food arrived warm in sealed containers and intact.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                >
                  <ClipboardCheck className="h-4 w-4" /> Confirm Receipt
                </button>
              )}
            </div>
          );
        })}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          Goods Handover Batches ({myGoodsBatches.length})
        </h2>
        {myGoodsBatches.map((b) => {
          const req = state.goodsDonationRequests.find((r) => r.id === b.goodsDonationRequestId);
          const offer = req
            ? state.goodsDonations.find((g) => g.id === req.goodsDonationId)
            : undefined;
          if (!req || !offer) return null;
          const provider = state.organisations.find((o) => o.id === offer.providerOrganisationId);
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
                  From: <strong>{provider?.name ?? 'Verified Provider'}</strong> • Sent:{' '}
                  <strong>
                    {b.quantitySent} {offer.quantityUnit}
                  </strong>
                </p>
                {b.quantityReceived !== null && (
                  <p className="text-[#46524E]">
                    Confirmed Received: <strong>{b.quantityReceived}</strong> / {b.quantitySent}{' '}
                    • Note: {b.conditionNote}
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
                    setConditionNote('Items received in clean, usable condition.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                >
                  <ClipboardCheck className="h-4 w-4" /> Confirm Receipt &amp; Condition
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={`Confirm Receipt – ${confirmTarget?.title}`}
        subtitle={`${confirmTarget?.batchLabel} • Provider Sent: ${confirmTarget?.quantitySent} ${confirmTarget?.unit}`}
        maxWidth="md"
      >
        {confirmTarget && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Actual Quantity Received (Max {confirmTarget.quantitySent} {confirmTarget.unit}) *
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
                  Partial receipt detected ({qtyReceived}/{confirmTarget.quantitySent}). Discrepancy
                  will be flagged automatically.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Condition &amp; Receipt Note *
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
                  Discrepancy Explanation / Resolution Note
                </label>
                <input
                  type="text"
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="e.g., Damaged items excluded upon inspection"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
              >
                Confirm Receipt
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
