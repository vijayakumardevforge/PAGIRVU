import React, { useState } from 'react';
import { Coins, History, Info, Plus, Truck } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { TrustDonationDetailsCard } from '../../components/common/TrustDonationDetailsCard';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import {
  blockInvalidIntegerKeys,
  formatCurrency,
  formatDate,
  formatDateTime,
  getEffectiveFoodStatus,
  getFoodSentForRequest,
  getGoodsSentForRequest,
  NumericInputValue,
  parseNumericInput,
  toDateInputValue,
} from '../../utils/format';

export const ProviderHandoverPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [batchModal, setBatchModal] = useState<{
    category: 'FOOD' | 'GOODS';
    requestId: string;
    title: string;
    remainingToSend: number;
    unit: string;
  } | null>(null);
  const [batchLabel, setBatchLabel] = useState('');
  const [quantitySent, setQuantitySent] = useState<NumericInputValue>(1);

  if (!currentUser || !currentOrganisation) return null;

  const myFoodIds = new Set(
    state.foodDonations
      .filter((f) => f.providerOrganisationId === currentOrganisation.id)
      .map((f) => f.id),
  );
  const acceptedFood = state.foodDonationRequests.filter(
    (r) => myFoodIds.has(r.foodDonationId) && r.status === 'ACCEPTED',
  );

  const myGoodsIds = new Set(
    state.goodsDonations
      .filter((g) => g.providerOrganisationId === currentOrganisation.id)
      .map((g) => g.id),
  );
  const acceptedGoods = state.goodsDonationRequests.filter(
    (r) => myGoodsIds.has(r.goodsDonationId) && r.status === 'ACCEPTED',
  );

  const getNgoName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchModal || typeof quantitySent !== 'number' || quantitySent < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createHandoverBatch({
        donationRequestId: batchModal.requestId,
        batchLabel: batchLabel || 'Batch #1',
        quantitySent,
        pickupContact: currentOrganisation.contactPhone || currentUser.phone,
      }),
    );
    if (ok) {
      setBatchModal(null);
      setBatchLabel('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Handover Management (Direct Provider Delivery)"
        description="Create delivery batches up to the agreed allocation quantity and mark each batch handed over. NGOs separately confirm receipt."
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          Accepted Food Allocations ({acceptedFood.length})
        </h2>
        {acceptedFood.map((r) => {
          const offer = state.foodDonations.find((f) => f.id === r.foodDonationId);
          if (!offer) return null;
          const sent = getFoodSentForRequest(r.id, state.foodHandovers);
          const remaining = (r.agreedQuantity ?? 0) - sent;
          const batches = state.foodHandovers.filter((h) => h.foodDonationRequestId === r.id);
          const effectiveOfferStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
          const dispatchBlocked =
            effectiveOfferStatus === 'EXPIRED' || effectiveOfferStatus === 'CLOSED';

          return (
            <div
              key={r.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-navy-900">{offer.foodName}</h3>
                    {dispatchBlocked && <StatusBadge status={effectiveOfferStatus} />}
                  </div>
                  <p className="text-xs text-[#64716D]">
                    Recipient NGO: <strong>{getNgoName(r.ngoOrganisationId)}</strong> • Agreed:{' '}
                    <strong>
                      {r.agreedQuantity} {offer.quantityUnit}
                    </strong>{' '}
                    • Sent: <strong>{sent}</strong> • Remaining to dispatch:{' '}
                    <strong className="text-forest-800">{remaining}</strong>
                  </p>
                  {dispatchBlocked && remaining > 0 && (
                    <p className="mt-1 text-xs font-medium text-rose-700">
                      This food listing is {effectiveOfferStatus.toLowerCase()} — further handover dispatch is disabled.
                    </p>
                  )}
                </div>
                {remaining > 0 && (
                  <button
                    type="button"
                    disabled={dispatchBlocked}
                    onClick={() => {
                      setBatchModal({
                        category: 'FOOD',
                        requestId: r.id,
                        title: offer.foodName,
                        remainingToSend: remaining,
                        unit: offer.quantityUnit,
                      });
                      setBatchLabel(`Batch #${batches.length + 1}`);
                      setQuantitySent(remaining);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create &amp; Mark Handover Batch
                  </button>
                )}
              </div>

              {batches.length > 0 && (
                <div className="space-y-2 border-t border-[#F1F5F3] pt-3">
                  {batches.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F7F8F6] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-navy-900">{b.batchLabel}</span> • Sent:{' '}
                        <strong>
                          {b.quantitySent} {offer.quantityUnit}
                        </strong>
                        {b.quantityReceived !== null && (
                          <span>
                            {' '}
                            • NGO Received:{' '}
                            <strong className="text-emerald-700">{b.quantityReceived}</strong>
                          </span>
                        )}
                        {b.conditionNote && (
                          <p className="mt-0.5 text-[11px] text-[#64716D]">
                            NGO Note: {b.conditionNote}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={b.confirmationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          Accepted Goods Allocations ({acceptedGoods.length})
        </h2>
        {acceptedGoods.map((r) => {
          const offer = state.goodsDonations.find((g) => g.id === r.goodsDonationId);
          if (!offer) return null;
          const sent = getGoodsSentForRequest(r.id, state.goodsHandovers);
          const remaining = (r.agreedQuantity ?? 0) - sent;
          const batches = state.goodsHandovers.filter((h) => h.goodsDonationRequestId === r.id);

          return (
            <div
              key={r.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">{offer.itemName}</h3>
                  <p className="text-xs text-[#64716D]">
                    Recipient NGO: <strong>{getNgoName(r.ngoOrganisationId)}</strong> • Agreed:{' '}
                    <strong>
                      {r.agreedQuantity} {offer.quantityUnit}
                    </strong>{' '}
                    • Sent: <strong>{sent}</strong> • Remaining: <strong>{remaining}</strong>
                  </p>
                </div>
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBatchModal({
                        category: 'GOODS',
                        requestId: r.id,
                        title: offer.itemName,
                        remainingToSend: remaining,
                        unit: offer.quantityUnit,
                      });
                      setBatchLabel(`Batch #${batches.length + 1}`);
                      setQuantitySent(remaining);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                  >
                    <Truck className="h-3.5 w-3.5" /> Create &amp; Mark Handover Batch
                  </button>
                )}
              </div>

              {batches.length > 0 && (
                <div className="space-y-2 border-t border-[#F1F5F3] pt-3">
                  {batches.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F7F8F6] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-navy-900">{b.batchLabel}</span> • Sent:{' '}
                        <strong>
                          {b.quantitySent} {offer.quantityUnit}
                        </strong>
                        {b.quantityReceived !== null && (
                          <span>
                            {' '}
                            • NGO Received:{' '}
                            <strong className="text-emerald-700">{b.quantityReceived}</strong>
                          </span>
                        )}
                        {b.discrepancyFlagged && (
                          <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                            Discrepancy Flagged
                          </span>
                        )}
                      </div>
                      <StatusBadge status={b.confirmationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(batchModal)}
        onClose={() => setBatchModal(null)}
        title={`Create & Mark Handover Batch – ${batchModal?.title}`}
        subtitle={`Max remaining to send: ${batchModal?.remainingToSend} ${batchModal?.unit}`}
        maxWidth="md"
      >
        <form onSubmit={handleBatchSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Batch Label *</label>
            <input
              type="text"
              required
              value={batchLabel}
              onChange={(e) => setBatchLabel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              Quantity Sent ({batchModal?.unit}) *
            </label>
            <input
              type="number"
              min={1}
              max={batchModal?.remainingToSend ?? 1}
              required
              value={quantitySent}
              onKeyDown={blockInvalidIntegerKeys}
              onChange={(e) =>
                setQuantitySent(
                  parseNumericInput(e.target.value, {
                    max: batchModal?.remainingToSend ?? 100000,
                  }),
                )
              }
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBatchModal(null)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
            >
              Mark Handed Over
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const ProviderMoneyPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const approvedNgos = state.organisations.filter(
    (o) =>
      o.organisationType === 'NGO' &&
      o.verificationStatus === 'APPROVED' &&
      o.organisationStatus === 'ACTIVE',
  );

  const [selectedNgoId, setSelectedNgoId] = useState(approvedNgos[0]?.id ?? '');
  const [reportedAmount, setReportedAmount] = useState<NumericInputValue>(25000);
  const [contributionDate, setContributionDate] = useState(() => toDateInputValue(new Date()));
  const [referenceNote, setReferenceNote] = useState('');
  const [donorNote, setDonorNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const effectiveSelectedNgoId = selectedNgoId || approvedNgos[0]?.id || '';
  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const selectedNgo = approvedNgos.find((n) => n.id === effectiveSelectedNgoId);
  const selectedNgoAcceptsMoney = selectedNgo
    ? Boolean(
        selectedNgo.acceptsMoneyDonations ??
          (selectedNgo.bankName || selectedNgo.upiId),
      )
    : false;
  const myMoney = state.moneyDonations.filter(
    (m) => m.donorOrganisationId === currentOrganisation.id,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof reportedAmount !== 'number' || reportedAmount < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.recordMoneyDonation({
        ngoId: effectiveSelectedNgoId,
        reportedAmount,
        contributionDate,
        referenceNote: referenceNote.trim(),
        donorNote: donorNote.trim(),
      }),
    );
    if (ok) {
      setReferenceNote('');
      setDonorNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Direct Money Contributions"
        description="Contact and pay verified NGOs directly outside Pagirvu, then record your contribution for NGO confirmation."
      />
      <OrgStatusGateBanner />

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Important External Payment Rule:</strong> All monetary payments take place{' '}
          <strong>outside Pagirvu</strong> directly between your organisation and the NGO. Pagirvu
          has no payment gateway, wallet, or escrow, and never stores bank passwords, card numbers,
          or UPI PINs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3">
            <h2 className="text-sm font-semibold text-navy-900">
              Verified NGO Contact &amp; Donation Details
            </h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#46524E]">
                Select Recipient Trust / NGO *
              </label>
              <select
                value={effectiveSelectedNgoId}
                onChange={(e) => setSelectedNgoId(e.target.value)}
                className="w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {approvedNgos.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                    {n.acceptsMoneyDonations === false && !n.bankName && !n.upiId
                      ? ' (Money donations disabled)'
                      : ''}
                  </option>
                ))}
              </select>
            </div>
            {selectedNgo && <TrustDonationDetailsCard organisation={selectedNgo} />}
          </div>

          {canDonate && selectedNgo && !selectedNgoAcceptsMoney && (
            <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 text-xs text-[#64716D] shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
              <strong className="text-[#182329]">{selectedNgo.name}</strong> has not enabled direct
              money donations in its Trust Profile. Select a trust accepting money donations to log a
              direct external contribution.
            </div>
          )}

          {canDonate && selectedNgoAcceptsMoney && (
            <form
              onSubmit={handleSubmit}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Coins className="h-4 w-4 text-amber-600" />
                Record External Direct Contribution
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#46524E]">
                    Reported Amount (INR) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000000}
                    required
                    value={reportedAmount}
                    onChange={(e) =>
                      setReportedAmount(
                        parseNumericInput(e.target.value, {
                          max: 100000000,
                          integerOnly: false,
                        }),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#46524E]">Date Paid *</label>
                  <input
                    type="date"
                    required
                    value={contributionDate}
                    onChange={(e) => setContributionDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  External Reference / Channel Note *
                </label>
                <input
                  type="text"
                  required
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder="e.g., Direct NEFT Ref / Cheque # / Direct UPI Ref"
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">Purpose Note</label>
                <textarea
                  rows={2}
                  value={donorNote}
                  onChange={(e) => setDonorNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#126B43] py-2.5 text-xs font-semibold text-white hover:bg-[#0E5837]"
              >
                Log Reported Contribution
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-7 rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <h2 className="mb-4 text-base font-semibold text-navy-900">
            My Recorded Direct Money Contributions ({myMoney.length})
          </h2>
          <div className="space-y-3">
            {myMoney.map((m) => {
              const ngo = state.organisations.find((o) => o.id === m.ngoOrganisationId);
              return (
                <div
                  key={m.id}
                  className="rounded-lg border border-[#E5E9E6] p-4 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-navy-900">{ngo?.name}</span>
                    <StatusBadge status={m.confirmationStatus} />
                  </div>
                  <p className="text-[#46524E]">
                    Donor-Reported: <strong>{formatCurrency(m.reportedAmount)}</strong>
                    {m.confirmedAmount !== null && (
                      <>
                        {' '}
                        • NGO-Confirmed:{' '}
                        <strong className="text-emerald-700">
                          {formatCurrency(m.confirmedAmount)}
                        </strong>
                      </>
                    )}
                    {' '}• Paid on {formatDate(m.contributionDate)}
                  </p>
                  <p className="text-[#64716D]">Reference: {m.referenceNote}</p>
                  {m.ngoNote && (
                    <p className="rounded bg-[#F7F8F6] p-2 text-[#46524E]">
                      <strong>NGO Feedback:</strong> {m.ngoNote}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProviderHistoryPage: React.FC = () => {
  const { state, currentOrganisation } = useDemoApp();
  if (!currentOrganisation) return null;

  const myAudit = state.auditRecords.filter(
    (a) =>
      state.users.some(
        (u) => u.id === a.actorUserId && u.organisationId === currentOrganisation.id,
      ) || a.targetId === currentOrganisation.id,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Donation History"
        description="Complete timeline of offers, responses, handovers, and account events for your organisation."
      />
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
          <History className="h-4 w-4 text-forest-800" />
          Organisation Activity Records ({myAudit.length})
        </div>
        <div className="divide-y divide-[#F1F5F3]">
          {myAudit.map((rec) => (
            <div key={rec.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
              <div>
                <StatusBadge status="PENDING" label={rec.actionType} className="mr-2" />
                <span className="text-[#46524E]">{rec.summary}</span>
              </div>
              <span className="text-[#7E8985]">{formatDateTime(rec.actionTime)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
