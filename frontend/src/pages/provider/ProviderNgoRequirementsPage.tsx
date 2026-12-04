import React, { useState } from 'react';
import { ClipboardList, MapPin, Send } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { FoodRequirement, GoodsRequirement } from '../../types';
import {
  formatDate,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
} from '../../utils/format';

export const ProviderNgoRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [catTab, setCatTab] = useState<'FOOD' | 'GOODS'>('FOOD');
  const [locationFilter, setLocationFilter] = useState('');

  const [respondFoodReq, setRespondFoodReq] = useState<FoodRequirement | null>(null);
  const [respondGoodsReq, setRespondGoodsReq] = useState<GoodsRequirement | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [proposedQty, setProposedQty] = useState(1);
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getNgoName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  const myCompatibleFoodOffers = respondFoodReq
    ? state.foodDonations.filter(
        (f) =>
          f.providerOrganisationId === currentOrganisation.id &&
          f.quantityUnit === respondFoodReq.quantityUnit &&
          f.status !== 'CLOSED' &&
          f.status !== 'EXPIRED' &&
          getFoodRemainingQuantity(f, state.foodDonationRequests) > 0,
      )
    : [];

  const myCompatibleGoodsOffers = respondGoodsReq
    ? state.goodsDonations.filter(
        (g) =>
          g.providerOrganisationId === currentOrganisation.id &&
          g.quantityUnit === respondGoodsReq.quantityUnit &&
          g.status !== 'CLOSED' &&
          getGoodsRemainingQuantity(g, state.goodsDonationRequests) > 0,
      )
    : [];

  const handleFoodRespond = (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondFoodReq || !selectedOfferId) return;
    const ok = runAction((s) =>
      pagirvuMockService.createFoodRequestOrResponse(s, currentUser.id, {
        foodDonationId: selectedOfferId,
        ngoOrganisationId: respondFoodReq.ngoOrganisationId,
        foodRequirementId: respondFoodReq.id,
        initiatedBy: 'PROVIDER',
        proposedQuantity: proposedQty,
        note,
      }),
    );
    if (ok) {
      setRespondFoodReq(null);
      setSelectedOfferId('');
      setNote('');
    }
  };

  const handleGoodsRespond = (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondGoodsReq || !selectedOfferId) return;
    const ok = runAction((s) =>
      pagirvuMockService.createGoodsRequestOrResponse(s, currentUser.id, {
        goodsDonationId: selectedOfferId,
        ngoOrganisationId: respondGoodsReq.ngoOrganisationId,
        goodsRequirementId: respondGoodsReq.id,
        initiatedBy: 'PROVIDER',
        proposedQuantity: proposedQty,
        note,
      }),
    );
    if (ok) {
      setRespondGoodsReq(null);
      setSelectedOfferId('');
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Published NGO Requirements"
        description="Browse Food and Goods requirements published by verified NGOs and respond by linking one of your compatible published listings."
      />
      <OrgStatusGateBanner />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCatTab('FOOD')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              catTab === 'FOOD'
                ? 'bg-forest-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            Food Requirements ({state.foodRequirements.length})
          </button>
          <button
            type="button"
            onClick={() => setCatTab('GOODS')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              catTab === 'GOODS'
                ? 'bg-forest-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            Goods Requirements ({state.goodsRequirements.length})
          </button>
        </div>

        <input
          type="text"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          placeholder="Filter by location..."
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        />
      </div>

      {catTab === 'FOOD' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.foodRequirements
            .filter(
              (r) =>
                !locationFilter.trim() ||
                r.location.toLowerCase().includes(locationFilter.trim().toLowerCase()),
            )
            .map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-forest-800">
                      {getNgoName(req.ngoOrganisationId)}
                    </p>
                    <h3 className="text-base font-bold text-navy-900">{req.title}</h3>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
                <p className="text-xs text-slate-600">{req.notes}</p>
                <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                  <span>
                    Needed: <strong>{req.requiredQuantity} {req.quantityUnit}</strong>
                  </span>
                  <span>Meal: {req.mealCategory}</span>
                  <span>Date: {formatDate(req.requiredDate)}</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {req.location}
                  </span>
                </div>
                {canDonate && currentOrganisation.offersFood && req.status !== 'CLOSED' && req.status !== 'FULFILLED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRespondFoodReq(req);
                      setProposedQty(req.requiredQuantity);
                      setSelectedOfferId('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    <Send className="h-3.5 w-3.5" /> Respond with Food Listing
                  </button>
                )}
              </div>
            ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.goodsRequirements
            .filter(
              (r) =>
                !locationFilter.trim() ||
                r.location.toLowerCase().includes(locationFilter.trim().toLowerCase()),
            )
            .map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-forest-800">
                      {getNgoName(req.ngoOrganisationId)}
                    </p>
                    <h3 className="text-base font-bold text-navy-900">{req.itemName}</h3>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
                <p className="text-xs text-slate-600">{req.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                  <span>
                    Needed: <strong>{req.requiredQuantity} {req.quantityUnit}</strong>
                  </span>
                  <span>Category: {req.category}</span>
                  <span>Needed By: {formatDate(req.requiredByDate)}</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {req.location}
                  </span>
                </div>
                {canDonate && currentOrganisation.offersGoods && req.status !== 'CLOSED' && req.status !== 'FULFILLED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRespondGoodsReq(req);
                      setProposedQty(req.requiredQuantity);
                      setSelectedOfferId('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    <Send className="h-3.5 w-3.5" /> Respond with Goods Listing
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Respond to Food Requirement Modal */}
      <Modal
        open={Boolean(respondFoodReq)}
        onClose={() => setRespondFoodReq(null)}
        title={`Respond to ${respondFoodReq?.title}`}
        subtitle={`Linked NGO Requirement (${respondFoodReq?.requiredQuantity} ${respondFoodReq?.quantityUnit})`}
        maxWidth="md"
      >
        <form onSubmit={handleFoodRespond} className="space-y-4">
          {myCompatibleFoodOffers.length === 0 ? (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              No active food listings match unit <strong>{respondFoodReq?.quantityUnit}</strong> with
              remaining capacity. Publish a compatible food listing first.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Select Published Food Listing *
                </label>
                <select
                  required
                  value={selectedOfferId}
                  onChange={(e) => setSelectedOfferId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Choose a compatible listing...</option>
                  {myCompatibleFoodOffers.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.foodName} ({getFoodRemainingQuantity(f, state.foodDonationRequests)}{' '}
                      {f.quantityUnit} available)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Proposed Quantity ({respondFoodReq?.quantityUnit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={proposedQty}
                  onChange={(e) => setProposedQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Response Note</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRespondFoodReq(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Submit Offer Response
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>

      {/* Respond to Goods Requirement Modal */}
      <Modal
        open={Boolean(respondGoodsReq)}
        onClose={() => setRespondGoodsReq(null)}
        title={`Respond to ${respondGoodsReq?.itemName}`}
        subtitle={`Linked NGO Requirement (${respondGoodsReq?.requiredQuantity} ${respondGoodsReq?.quantityUnit})`}
        maxWidth="md"
      >
        <form onSubmit={handleGoodsRespond} className="space-y-4">
          {myCompatibleGoodsOffers.length === 0 ? (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              No active goods listings match unit <strong>{respondGoodsReq?.quantityUnit}</strong>{' '}
              with remaining capacity.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Select Published Goods Listing *
                </label>
                <select
                  required
                  value={selectedOfferId}
                  onChange={(e) => setSelectedOfferId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Choose a compatible listing...</option>
                  {myCompatibleGoodsOffers.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.itemName} ({getGoodsRemainingQuantity(g, state.goodsDonationRequests)}{' '}
                      {g.quantityUnit} available)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Proposed Quantity ({respondGoodsReq?.quantityUnit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={proposedQty}
                  onChange={(e) => setProposedQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Response Note</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRespondGoodsReq(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Submit Offer Response
                </button>
              </div>
            </>
          )}
        </form>
      </Modal>
    </div>
  );
};
