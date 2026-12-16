import React, { useState } from 'react';
import { ClipboardCheck, Truck } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { formatDateTime, getFoodSentForRequest, getGoodsSentForRequest } from '../../utils/format';

export const NgoIncomingDonationsPage: React.FC = () => {
  const { state, currentOrganisation } = useDemoApp();
  if (!currentOrganisation) return null;

  const acceptedFood = state.foodDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED',
  );
  const acceptedGoods = state.goodsDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED',
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incoming Accepted Donations"
        description="Track accepted food and goods allocations, provider contact details, and delivery batch progress."
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          Incoming Food Allocations ({acceptedFood.length})
        </h2>
        {acceptedFood.map((r) => {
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
        })}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          Incoming Goods Allocations ({acceptedGoods.length})
        </h2>
        {acceptedGoods.map((r) => {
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
        })}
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
  const [qtyReceived, setQtyReceived] = useState(0);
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
    if (!confirmTarget) return;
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
                onChange={(e) => setQtyReceived(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
              {qtyReceived < confirmTarget.quantitySent && (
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
            {qtyReceived < confirmTarget.quantitySent && (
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
