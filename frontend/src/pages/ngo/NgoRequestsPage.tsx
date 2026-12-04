import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';

export const NgoRequestsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [tab, setTab] = useState<'FOOD' | 'GOODS'>('FOOD');

  if (!currentUser || !currentOrganisation) return null;

  const myFoodReqs = state.foodDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );
  const myGoodsReqs = state.goodsDonationRequests.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );

  const getProviderName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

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
            tab === 'FOOD' ? 'bg-forest-900 text-white' : 'border border-slate-200 bg-white'
          }`}
        >
          Food Requests ({myFoodReqs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('GOODS')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'GOODS' ? 'bg-forest-900 text-white' : 'border border-slate-200 bg-white'
          }`}
        >
          Goods Requests ({myGoodsReqs.length})
        </button>
      </div>

      {tab === 'FOOD' ? (
        <div className="space-y-4">
          {myFoodReqs.map((r) => {
            const offer = state.foodDonations.find((f) => f.id === r.foodDonationId)!;
            const canDecideProviderResponse =
              r.initiatedBy === 'PROVIDER' && r.status === 'PENDING';
            const canDecideRevision = r.status === 'REVISION_PROPOSED';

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
                      <p className="text-xs text-slate-500">Note: {r.decisionNote}</p>
                    )}
                  </div>

                  {canDecideProviderResponse && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideFoodRequest(s, currentUser.id, r.id, 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Offer
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideFoodRequest(s, currentUser.id, r.id, 'REJECT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  )}

                  {canDecideRevision && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideFoodRequest(
                              s,
                              currentUser.id,
                              r.id,
                              'ACCEPT_REVISION',
                            ),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Revised ({r.revisedQuantity})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideFoodRequest(
                              s,
                              currentUser.id,
                              r.id,
                              'REJECT_REVISION',
                            ),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800"
                      >
                        <X className="h-3.5 w-3.5" /> Reject Revision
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
            const offer = state.goodsDonations.find((g) => g.id === r.goodsDonationId)!;
            const canDecideProviderResponse =
              r.initiatedBy === 'PROVIDER' && r.status === 'PENDING';
            const canDecideRevision = r.status === 'REVISION_PROPOSED';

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
                          runAction((s) =>
                            pagirvuMockService.decideGoodsRequest(s, currentUser.id, r.id, 'ACCEPT'),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Offer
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
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                    </div>
                  )}

                  {canDecideRevision && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideGoodsRequest(
                              s,
                              currentUser.id,
                              r.id,
                              'ACCEPT_REVISION',
                            ),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Revised ({r.revisedQuantity})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runAction((s) =>
                            pagirvuMockService.decideGoodsRequest(
                              s,
                              currentUser.id,
                              r.id,
                              'REJECT_REVISION',
                            ),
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
    </div>
  );
};
