import React, { useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { getFoodRemainingQuantity, getGoodsRemainingQuantity } from '../../utils/format';

export const ProviderRequestsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [tab, setTab] = useState<'FOOD' | 'GOODS'>('FOOD');
  const [revTarget, setRevTarget] = useState<{
    category: 'FOOD' | 'GOODS';
    id: string;
    title: string;
    unit: string;
    max: number;
    currentProposed: number;
  } | null>(null);
  const [revisedQty, setRevisedQty] = useState(1);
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

  const getNgoName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTarget) return;
    const ok = runAction((s) =>
      revTarget.category === 'FOOD'
        ? pagirvuMockService.decideFoodRequest(
            s,
            currentUser.id,
            revTarget.id,
            'PROPOSE_REVISION',
            revisedQty,
            revNote,
          )
        : pagirvuMockService.decideGoodsRequest(
            s,
            currentUser.id,
            revTarget.id,
            'PROPOSE_REVISION',
            revisedQty,
            revNote,
          ),
    );
    if (ok) {
      setRevTarget(null);
      setRevNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donation Requests & Proposals"
        description="Accept, reject, or propose a revised quantity on NGO requests; track your responses to NGO requirements."
      />
      <OrgStatusGateBanner />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('FOOD')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'FOOD' ? 'bg-forest-900 text-white' : 'border border-slate-200 bg-white'
          }`}
        >
          Food Requests ({foodReqs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('GOODS')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'GOODS' ? 'bg-forest-900 text-white' : 'border border-slate-200 bg-white'
          }`}
        >
          Goods Requests ({goodsReqs.length})
        </button>
      </div>

      {tab === 'FOOD' ? (
        <div className="space-y-4">
          {foodReqs.map((r) => {
            const offer = myFoodOffers.find((f) => f.id === r.foodDonationId)!;
            const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
            const isNgoInitiatedPending = r.initiatedBy === 'NGO' && r.status === 'PENDING';
            return (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-navy-900">{offer.foodName}</span>
                      <StatusBadge status={r.status} />
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Initiated by: {r.initiatedBy}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      NGO: <strong>{getNgoName(r.ngoOrganisationId)}</strong> • Proposed:{' '}
                      <strong>
                        {r.proposedQuantity} {offer.quantityUnit}
                      </strong>
                      {r.revisedQuantity !== null && (
                        <>
                          {' '}
                          • Revised Proposal:{' '}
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
                      <p className="text-xs text-slate-500">Note: {r.decisionNote}</p>
                    )}
                    {r.status === 'REVISION_PROPOSED' && (
                      <p className="text-xs font-medium text-amber-800">
                        Awaiting NGO acceptance of revised quantity ({r.revisedQuantity}{' '}
                        {offer.quantityUnit}).
                      </p>
                    )}
                    {r.initiatedBy === 'PROVIDER' && r.status === 'PENDING' && (
                      <p className="text-xs text-slate-500">
                        Provider response awaiting NGO approval.
                      </p>
                    )}
                  </div>

                  {isNgoInitiatedPending && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideFoodRequest(s, currentUser.id, r.id, 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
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
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" /> Propose Revised Qty
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideFoodRequest(s, currentUser.id, r.id, 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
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
            const offer = myGoodsOffers.find((g) => g.id === r.goodsDonationId)!;
            const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
            const isNgoInitiatedPending = r.initiatedBy === 'NGO' && r.status === 'PENDING';
            return (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-navy-900">{offer.itemName}</span>
                      <StatusBadge status={r.status} />
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Initiated by: {r.initiatedBy}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      NGO: <strong>{getNgoName(r.ngoOrganisationId)}</strong> • Proposed:{' '}
                      <strong>
                        {r.proposedQuantity} {offer.quantityUnit}
                      </strong>
                      {r.revisedQuantity !== null && ` • Revised: ${r.revisedQuantity}`}
                      {r.agreedQuantity !== null && ` • Agreed: ${r.agreedQuantity}`}
                    </p>
                  </div>

                  {isNgoInitiatedPending && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideGoodsRequest(s, currentUser.id, r.id, 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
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
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" /> Propose Revised Qty
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideGoodsRequest(s, currentUser.id, r.id, 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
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
        title={`Propose Revised Quantity – ${revTarget?.title}`}
        subtitle={`Moves request to REVISION_PROPOSED until NGO accepts (Available: ${revTarget?.max} ${revTarget?.unit}).`}
        maxWidth="md"
      >
        <form onSubmit={handleRevisionSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Revised Quantity ({revTarget?.unit}) *
            </label>
            <input
              type="number"
              min={1}
              max={revTarget?.max ?? 1}
              required
              value={revisedQty}
              onChange={(e) => setRevisedQty(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Reason / Note *</label>
            <textarea
              rows={2}
              required
              value={revNote}
              onChange={(e) => setRevNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Explain partial allocation or schedule constraint..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Send Revision Proposal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
