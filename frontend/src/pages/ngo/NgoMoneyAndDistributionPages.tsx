import React, { useState } from 'react';
import { AlertTriangle, Check, HandHeart, History, Plus } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { MoneyDonationRecord } from '../../types';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format';

export const NgoMoneyContributionsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [actionTarget, setActionTarget] = useState<{
    record: MoneyDonationRecord;
    mode: 'CONFIRM' | 'DISPUTE';
  } | null>(null);
  const [confirmedAmt, setConfirmedAmt] = useState(0);
  const [ngoNote, setNgoNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const myMoney = state.moneyDonations.filter(
    (m) => m.ngoOrganisationId === currentOrganisation.id,
  );
  const totalReported = myMoney.reduce((s, m) => s + m.reportedAmount, 0);
  const totalConfirmed = myMoney
    .filter((m) => m.confirmationStatus === 'CONFIRMED')
    .reduce((s, m) => s + (m.confirmedAmount ?? 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget) return;
    const ok = runAction((s) =>
      pagirvuMockService.confirmOrDisputeMoney(
        s,
        currentUser.id,
        actionTarget.record.id,
        actionTarget.mode === 'CONFIRM' ? 'CONFIRMED' : 'DISPUTED',
        confirmedAmt,
        ngoNote,
      ),
    );
    if (ok) {
      setActionTarget(null);
      setNgoNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Direct Money Contributions (NGO Verification)"
        description="Confirm, update, or dispute direct external contributions reported by donor organisations."
      />
      <OrgStatusGateBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Donor-Reported Total (Unverified + Verified)</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{formatCurrency(totalReported)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">NGO-Confirmed Total (Verified Receipt)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatCurrency(totalConfirmed)}</p>
        </div>
      </div>

      <div className="space-y-3">
        {myMoney.map((m) => {
          const donor = state.organisations.find((o) => o.id === m.donorOrganisationId);
          return (
            <div
              key={m.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-navy-900">{donor?.name}</span>
                  <StatusBadge status={m.confirmationStatus} />
                </div>
                <p className="text-slate-700">
                  Donor Reported: <strong>{formatCurrency(m.reportedAmount)}</strong>
                  {m.confirmedAmount !== null && (
                    <>
                      {' '}
                      • NGO Confirmed:{' '}
                      <strong className="text-emerald-700">
                        {formatCurrency(m.confirmedAmount)}
                      </strong>
                    </>
                  )}{' '}
                  • Date: {formatDate(m.contributionDate)}
                </p>
                <p className="text-slate-500">Ref: {m.referenceNote}</p>
                {m.ngoNote && <p className="text-slate-600">Note: {m.ngoNote}</p>}
              </div>

              {m.confirmationStatus !== 'CONFIRMED' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActionTarget({ record: m, mode: 'CONFIRM' });
                      setConfirmedAmt(m.reportedAmount);
                      setNgoNote('Direct transfer received in official NGO account.');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Confirm / Update
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionTarget({ record: m, mode: 'DISPUTE' });
                      setConfirmedAmt(0);
                      setNgoNote('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> Dispute
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={
          actionTarget?.mode === 'CONFIRM'
            ? 'Confirm / Update Direct Contribution'
            : 'Dispute Reported Contribution'
        }
        maxWidth="md"
      >
        {actionTarget && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {actionTarget.mode === 'CONFIRM' && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Actual Confirmed Amount (INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={confirmedAmt}
                  onChange={(e) => setConfirmedAmt(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700">
                NGO Verification / Dispute Note *
              </label>
              <textarea
                rows={3}
                required
                value={ngoNote}
                onChange={(e) => setNgoNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                  actionTarget.mode === 'CONFIRM' ? 'bg-forest-900' : 'bg-rose-600'
                }`}
              >
                {actionTarget.mode === 'CONFIRM' ? 'Confirm Amount' : 'Mark Disputed'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const NgoDistributionRecordsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [modalTarget, setModalTarget] = useState<{
    category: 'FOOD' | 'GOODS';
    handoverId: string;
    title: string;
    remainingDistributable: number;
    unit: string;
  } | null>(null);
  const [distQty, setDistQty] = useState(1);
  const [distDate, setDistDate] = useState('2026-12-03');
  const [beneficiarySummary, setBeneficiarySummary] = useState('');
  const [notes, setNotes] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const myFoodReqIds = new Set(
    state.foodDonationRequests
      .filter((r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED')
      .map((r) => r.id),
  );
  const confirmedFood = state.foodHandovers.filter(
    (h) => myFoodReqIds.has(h.foodDonationRequestId) && h.quantityReceived !== null,
  );

  const myGoodsReqIds = new Set(
    state.goodsDonationRequests
      .filter((r) => r.ngoOrganisationId === currentOrganisation.id && r.status === 'ACCEPTED')
      .map((r) => r.id),
  );
  const confirmedGoods = state.goodsHandovers.filter(
    (h) => myGoodsReqIds.has(h.goodsDonationRequestId) && h.quantityReceived !== null,
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTarget) return;
    const ok = runAction((s) =>
      modalTarget.category === 'FOOD'
        ? pagirvuMockService.recordFoodDistribution(s, currentUser.id, modalTarget.handoverId, {
            distributedQuantity: distQty,
            distributionDate: distDate,
            beneficiarySummary: beneficiarySummary.trim(),
            notes: notes.trim(),
          })
        : pagirvuMockService.recordGoodsDistribution(s, currentUser.id, modalTarget.handoverId, {
            distributedQuantity: distQty,
            distributionDate: distDate,
            beneficiarySummary: beneficiarySummary.trim(),
            notes: notes.trim(),
          }),
    );
    if (ok) {
      setModalTarget(null);
      setBeneficiarySummary('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Beneficiary Distribution Records (Phase 5)"
        description="Reuses confirmed Phase 2 & Phase 3 handover receipts. Cumulative distributed quantity can never exceed quantity actually received."
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-navy-900">
          Confirmed Food Receipts Eligible for Distribution ({confirmedFood.length})
        </h2>
        {confirmedFood.map((ho) => {
          const req = state.foodDonationRequests.find((r) => r.id === ho.foodDonationRequestId)!;
          const offer = state.foodDonations.find((f) => f.id === req.foodDonationId)!;
          const dists = state.foodDistributions.filter(
            (d) => d.foodHandoverConfirmationId === ho.id,
          );
          const alreadyDist = dists.reduce((s, d) => s + d.distributedQuantity, 0);
          const remaining = (ho.quantityReceived ?? 0) - alreadyDist;

          return (
            <div
              key={ho.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">
                    {offer.foodName} ({ho.batchLabel})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Actually Received: <strong>{ho.quantityReceived} {offer.quantityUnit}</strong> •
                    Distributed: <strong>{alreadyDist}</strong> • Remaining Available:{' '}
                    <strong className="text-forest-800">{remaining}</strong>
                  </p>
                </div>
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalTarget({
                        category: 'FOOD',
                        handoverId: ho.id,
                        title: offer.foodName,
                        remainingDistributable: remaining,
                        unit: offer.quantityUnit,
                      });
                      setDistQty(remaining);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Record Distribution
                  </button>
                )}
              </div>

              {dists.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  {dists.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap justify-between gap-2 rounded-lg bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-950"
                    >
                      <span>
                        <HandHeart className="mr-1.5 inline h-3.5 w-3.5 text-forest-800" />
                        <strong>
                          {d.distributedQuantity} {offer.quantityUnit}
                        </strong>{' '}
                        — {d.beneficiarySummary}
                      </span>
                      <span className="text-slate-500">{formatDate(d.distributionDate)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <h2 className="pt-2 text-base font-semibold text-navy-900">
          Confirmed Goods Receipts Eligible for Distribution ({confirmedGoods.length})
        </h2>
        {confirmedGoods.map((ho) => {
          const req = state.goodsDonationRequests.find((r) => r.id === ho.goodsDonationRequestId)!;
          const offer = state.goodsDonations.find((g) => g.id === req.goodsDonationId)!;
          const dists = state.goodsDistributions.filter(
            (d) => d.goodsHandoverConfirmationId === ho.id,
          );
          const alreadyDist = dists.reduce((s, d) => s + d.distributedQuantity, 0);
          const remaining = (ho.quantityReceived ?? 0) - alreadyDist;

          return (
            <div
              key={ho.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">
                    {offer.itemName} ({ho.batchLabel})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Actually Received: <strong>{ho.quantityReceived} {offer.quantityUnit}</strong> •
                    Distributed: <strong>{alreadyDist}</strong> • Remaining:{' '}
                    <strong className="text-forest-800">{remaining}</strong>
                  </p>
                </div>
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalTarget({
                        category: 'GOODS',
                        handoverId: ho.id,
                        title: offer.itemName,
                        remainingDistributable: remaining,
                        unit: offer.quantityUnit,
                      });
                      setDistQty(remaining);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Record Distribution
                  </button>
                )}
              </div>

              {dists.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  {dists.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap justify-between gap-2 rounded-lg bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-950"
                    >
                      <span>
                        <strong>
                          {d.distributedQuantity} {offer.quantityUnit}
                        </strong>{' '}
                        — {d.beneficiarySummary}
                      </span>
                      <span className="text-slate-500">{formatDate(d.distributionDate)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(modalTarget)}
        onClose={() => setModalTarget(null)}
        title={`Record Distribution – ${modalTarget?.title}`}
        subtitle={`Max remaining from received quantity: ${modalTarget?.remainingDistributable} ${modalTarget?.unit}`}
        maxWidth="md"
      >
        {modalTarget && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Distributed Qty ({modalTarget.unit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={modalTarget.remainingDistributable}
                  required
                  value={distQty}
                  onChange={(e) => setDistQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Distribution Date *
                </label>
                <input
                  type="date"
                  required
                  value={distDate}
                  onChange={(e) => setDistDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Beneficiary Group / Summary *
              </label>
              <input
                type="text"
                required
                value={beneficiarySummary}
                onChange={(e) => setBeneficiarySummary(e.target.value)}
                placeholder="e.g., 15 elderly residents at Mylapore day-care shelter"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Save Distribution Record
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const NgoHistoryPage: React.FC = () => {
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
        title="NGO Donation History"
        description="Chronological log of requirements, requests, receipt confirmations, distributions, and money verifications."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-navy-900">
          <History className="h-4 w-4 text-forest-800" />
          Activity Timeline ({myAudit.length})
        </div>
        <div className="divide-y divide-slate-100">
          {myAudit.map((rec) => (
            <div key={rec.id} className="flex flex-wrap justify-between gap-2 py-3 text-xs">
              <div>
                <StatusBadge status="PENDING" label={rec.actionType} className="mr-2" />
                <span className="text-slate-700">{rec.summary}</span>
              </div>
              <span className="text-slate-400">{formatDateTime(rec.actionTime)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
