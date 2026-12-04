import React, { useState } from 'react';
import { Clock, Eye, MapPin, Search, Send } from 'lucide-react';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { FoodDonation, GoodsDonation } from '../../types';
import {
  formatDateTime,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
  GOODS_CATEGORIES,
} from '../../utils/format';

export const NgoAvailableFoodPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SURPLUS' | 'PLANNED'>('ALL');
  const [detailOffer, setDetailOffer] = useState<FoodDonation | null>(null);
  const [requestOffer, setRequestOffer] = useState<FoodDonation | null>(null);
  const [reqQty, setReqQty] = useState(1);
  const [linkedReqId, setLinkedReqId] = useState('');
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getProviderName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  const visibleOffers = state.foodDonations.filter((f) => {
    const provider = state.organisations.find((o) => o.id === f.providerOrganisationId);
    if (!provider || provider.verificationStatus !== 'APPROVED' || provider.organisationStatus !== 'ACTIVE') {
      return false;
    }
    const rem = getFoodRemainingQuantity(f, state.foodDonationRequests);
    if (f.status === 'CLOSED' || f.status === 'EXPIRED' || rem <= 0) return false;
    const matchType = typeFilter === 'ALL' || f.foodType === typeFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      f.foodName.toLowerCase().includes(q) ||
      f.location.toLowerCase().includes(q) ||
      provider.name.toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const compatibleMyReqs = requestOffer
    ? state.foodRequirements.filter(
        (r) =>
          r.ngoOrganisationId === currentOrganisation.id &&
          r.quantityUnit === requestOffer.quantityUnit &&
          r.status !== 'CLOSED' &&
          r.status !== 'FULFILLED',
      )
    : [];

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOffer) return;
    const ok = runAction((s) =>
      pagirvuMockService.createFoodRequestOrResponse(s, currentUser.id, {
        foodDonationId: requestOffer.id,
        ngoOrganisationId: currentOrganisation.id,
        foodRequirementId: linkedReqId || null,
        initiatedBy: 'NGO',
        proposedQuantity: reqQty,
        note,
      }),
    );
    if (ok) {
      setRequestOffer(null);
      setLinkedReqId('');
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Available Food Donations"
        description="Browse Surplus and Planned food listings from verified providers and request available quantities."
      />
      <OrgStatusGateBanner />

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food name, provider, or location..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'SURPLUS' | 'PLANNED')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Food Types</option>
          <option value="SURPLUS">Surplus Food</option>
          <option value="PLANNED">Planned Food</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleOffers.map((offer) => {
          const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
          return (
            <div
              key={offer.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <img
                src={offer.imageUrl || PAGIRVU_IMAGES.food}
                alt={offer.foodName}
                className="h-44 w-full object-cover"
              />
              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-forest-800">
                    {getProviderName(offer.providerOrganisationId)}
                  </span>
                  <div className="flex gap-1.5">
                    <StatusBadge status={offer.foodType} />
                    <StatusBadge status={offer.status} />
                  </div>
                </div>
                <h3 className="text-base font-bold text-navy-900">{offer.foodName}</h3>
                <p className="text-xs text-slate-600">{offer.description}</p>
                <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
                  <p>
                    Remaining Available:{' '}
                    <strong className="text-forest-800">
                      {remaining} {offer.quantityUnit}
                    </strong>{' '}
                    (of {offer.totalQuantity} total)
                  </p>
                  <p className="flex items-center gap-1 text-slate-500">
                    <Clock className="h-3.5 w-3.5" /> Best Before:{' '}
                    {formatDateTime(offer.lastConsumptionDatetime)}
                  </p>
                  <p className="flex items-center gap-1 text-slate-500">
                    <MapPin className="h-3.5 w-3.5" /> {offer.location}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailOffer(offer)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </button>
                  {canDonate && (
                    <button
                      type="button"
                      onClick={() => {
                        setRequestOffer(offer);
                        setReqQty(Math.min(remaining, 30));
                        setLinkedReqId('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-forest-800"
                    >
                      <Send className="h-3.5 w-3.5" /> Request Food
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(detailOffer)}
        onClose={() => setDetailOffer(null)}
        title={detailOffer?.foodName ?? ''}
        subtitle={detailOffer ? getProviderName(detailOffer.providerOrganisationId) : undefined}
        maxWidth="lg"
      >
        {detailOffer && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">{detailOffer.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <span className="text-slate-500">Food Type / Meal</span>
                <p className="font-semibold">
                  {detailOffer.foodType} • {detailOffer.mealCategory}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Remaining Quantity</span>
                <p className="font-bold text-forest-800">
                  {getFoodRemainingQuantity(detailOffer, state.foodDonationRequests)}{' '}
                  {detailOffer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Prepared At</span>
                <p className="font-medium">{formatDateTime(detailOffer.preparationDatetime)}</p>
              </div>
              <div>
                <span className="text-slate-500">Last Consumption Deadline</span>
                <p className="font-medium text-rose-700">
                  {formatDateTime(detailOffer.lastConsumptionDatetime)}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Dispatch Address</span>
                <p className="font-medium">{detailOffer.location}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(requestOffer)}
        onClose={() => setRequestOffer(null)}
        title={`Request Food – ${requestOffer?.foodName}`}
        subtitle={
          requestOffer
            ? `Available: ${getFoodRemainingQuantity(requestOffer, state.foodDonationRequests)} ${requestOffer.quantityUnit}`
            : undefined
        }
        maxWidth="md"
      >
        {requestOffer && (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Requested Quantity ({requestOffer.quantityUnit}) *
              </label>
              <input
                type="number"
                min={1}
                max={getFoodRemainingQuantity(requestOffer, state.foodDonationRequests)}
                required
                value={reqQty}
                onChange={(e) => setReqQty(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {compatibleMyReqs.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Link to Existing Requirement (Optional)
                </label>
                <select
                  value={linkedReqId}
                  onChange={(e) => setLinkedReqId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Standalone request (no linked requirement)</option>
                  {compatibleMyReqs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.requiredQuantity} {r.quantityUnit})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700">Note for Provider</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Preferred receiving window or shelter note..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestOffer(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Request
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export const NgoAvailableGoodsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [catFilter, setCatFilter] = useState('ALL');
  const [requestOffer, setRequestOffer] = useState<GoodsDonation | null>(null);
  const [reqQty, setReqQty] = useState(1);
  const [linkedReqId, setLinkedReqId] = useState('');
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getProviderName = (id: string) =>
    state.organisations.find((o) => o.id === id)?.name ?? id;

  const visibleGoods = state.goodsDonations.filter((g) => {
    const provider = state.organisations.find((o) => o.id === g.providerOrganisationId);
    if (!provider || provider.verificationStatus !== 'APPROVED' || provider.organisationStatus !== 'ACTIVE') {
      return false;
    }
    const rem = getGoodsRemainingQuantity(g, state.goodsDonationRequests);
    if (g.status === 'CLOSED' || rem <= 0) return false;
    return catFilter === 'ALL' || g.category === catFilter;
  });

  const compatibleMyReqs = requestOffer
    ? state.goodsRequirements.filter(
        (r) =>
          r.ngoOrganisationId === currentOrganisation.id &&
          r.quantityUnit === requestOffer.quantityUnit &&
          r.status !== 'CLOSED' &&
          r.status !== 'FULFILLED',
      )
    : [];

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOffer) return;
    const ok = runAction((s) =>
      pagirvuMockService.createGoodsRequestOrResponse(s, currentUser.id, {
        goodsDonationId: requestOffer.id,
        ngoOrganisationId: currentOrganisation.id,
        goodsRequirementId: linkedReqId || null,
        initiatedBy: 'NGO',
        proposedQuantity: reqQty,
        note,
      }),
    );
    if (ok) {
      setRequestOffer(null);
      setLinkedReqId('');
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Available Goods & Gifts"
        description="Browse essential non-food items offered by approved providers and submit requests."
      />
      <OrgStatusGateBanner />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCatFilter('ALL')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            catFilter === 'ALL' ? 'bg-forest-900 text-white' : 'border border-slate-200 bg-white'
          }`}
        >
          All Categories
        </button>
        {GOODS_CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCatFilter(c.value)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              catFilter === c.value
                ? 'bg-forest-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleGoods.map((offer) => {
          const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
          return (
            <div
              key={offer.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <img
                src={offer.imageUrl || PAGIRVU_IMAGES.goods}
                alt={offer.itemName}
                className="h-44 w-full object-cover"
              />
              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-forest-800">
                    {getProviderName(offer.providerOrganisationId)}
                  </span>
                  <div className="flex gap-1.5">
                    <StatusBadge status="PENDING" label={offer.category} />
                    <StatusBadge status={offer.status} />
                  </div>
                </div>
                <h3 className="text-base font-bold text-navy-900">{offer.itemName}</h3>
                <p className="text-xs text-slate-600">{offer.description}</p>
                <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
                  <p>
                    Available:{' '}
                    <strong className="text-forest-800">
                      {remaining} {offer.quantityUnit}
                    </strong>{' '}
                    • Condition: <strong>{offer.condition}</strong>
                  </p>
                  <p className="text-slate-500">{offer.location}</p>
                </div>
                {canDonate && (
                  <button
                    type="button"
                    onClick={() => {
                      setRequestOffer(offer);
                      setReqQty(Math.min(remaining, 25));
                      setLinkedReqId('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                  >
                    <Send className="h-3.5 w-3.5" /> Request Goods
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(requestOffer)}
        onClose={() => setRequestOffer(null)}
        title={`Request Goods – ${requestOffer?.itemName}`}
        subtitle={
          requestOffer
            ? `Available: ${getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests)} ${requestOffer.quantityUnit}`
            : undefined
        }
        maxWidth="md"
      >
        {requestOffer && (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Requested Quantity ({requestOffer.quantityUnit}) *
              </label>
              <input
                type="number"
                min={1}
                max={getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests)}
                required
                value={reqQty}
                onChange={(e) => setReqQty(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {compatibleMyReqs.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Link to Existing Requirement (Optional)
                </label>
                <select
                  value={linkedReqId}
                  onChange={(e) => setLinkedReqId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Standalone request</option>
                  {compatibleMyReqs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.itemName} ({r.requiredQuantity} {r.quantityUnit})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700">Note</label>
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
                onClick={() => setRequestOffer(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Request
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
