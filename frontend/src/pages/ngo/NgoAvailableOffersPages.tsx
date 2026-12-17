import React, { useState } from 'react';
import { Clock, Eye, MapPin, Search, Send } from 'lucide-react';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { DirectContactInfoBox } from '../../components/common/DirectContactInfoBox';
import { VerificationLockedCard } from '../../components/common/VerificationLockedCard';
import { estimateFoodDistanceBetweenDistricts } from '../../utils/tnDistricts';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { FoodDonation, GoodsDonation } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatDateTime,
  formatGoodsCondition,
  formatServingArrangement,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
  GOODS_CATEGORIES,
  isFoodExpired,
  NumericInputValue,
  parseNumericInput,
} from '../../utils/format';

export const NgoAvailableFoodPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SURPLUS' | 'PLANNED'>('ALL');
  const [detailOffer, setDetailOffer] = useState<FoodDonation | null>(null);
  const [requestOffer, setRequestOffer] = useState<FoodDonation | null>(null);
  const [reqQty, setReqQty] = useState<NumericInputValue>(1);
  const [linkedReqId, setLinkedReqId] = useState('');
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getProviderOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getProviderName = (id: string) => getProviderOrg(id)?.name ?? id;

  const isFoodWithinReach = (f: FoodDonation, providerCity?: string): boolean => {
    const estimate = estimateFoodDistanceBetweenDistricts(
      f.district ?? providerCity ?? f.location,
      currentOrganisation.city,
    );
    if (estimate.isSameDistrict) {
      return true;
    }
    if (!f.allowCrossDistrict || !f.maxTransportDistanceKm || f.maxTransportDistanceKm <= 0) {
      return false;
    }
    return estimate.distanceKm !== null && estimate.distanceKm <= f.maxTransportDistanceKm;
  };

  const matchingOffers = state.foodDonations.filter((f) => {
    const provider = state.organisations.find((o) => o.id === f.providerOrganisationId);
    if (!provider || provider.verificationStatus !== 'APPROVED' || provider.organisationStatus !== 'ACTIVE') {
      return false;
    }
    if (!isFoodWithinReach(f, provider.city)) {
      return false;
    }
    const matchType = typeFilter === 'ALL' || f.foodType === typeFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      f.foodName.toLowerCase().includes(q) ||
      f.location.toLowerCase().includes(q) ||
      provider.city.toLowerCase().includes(q) ||
      provider.name.toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const visibleOffers = matchingOffers
    .filter((f) => {
      const effectiveStatus = getEffectiveFoodStatus(f, state.foodDonationRequests);
      const rem = getFoodRemainingQuantity(f, state.foodDonationRequests);
      return effectiveStatus !== 'CLOSED' && effectiveStatus !== 'EXPIRED' && rem > 0;
    })
    .sort((a, b) => {
      const distA = estimateFoodDistanceBetweenDistricts(
        a.district ?? getProviderOrg(a.providerOrganisationId)?.city ?? a.location,
        currentOrganisation.city,
      );
      const distB = estimateFoodDistanceBetweenDistricts(
        b.district ?? getProviderOrg(b.providerOrganisationId)?.city ?? b.location,
        currentOrganisation.city,
      );
      if (distA.isSameDistrict !== distB.isSameDistrict) {
        return distA.isSameDistrict ? -1 : 1;
      }
      return (distA.distanceKm ?? 9999) - (distB.distanceKm ?? 9999);
    });

  const expiredOffers = matchingOffers.filter((f) => {
    const effectiveStatus = getEffectiveFoodStatus(f, state.foodDonationRequests);
    return effectiveStatus === 'EXPIRED';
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

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOffer || typeof reqQty !== 'number' || reqQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createDonationRequest({
        donationId: requestOffer.id,
        requestedQuantity: reqQty,
        requestMessage: note,
        requirementId: linkedReqId || undefined,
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
        description={`Showing active food offers in ${currentOrganisation.city} and nearby districts within each donor's approved transport km limit.`}
      />
      <OrgStatusGateBanner />

      {!canDonate ? (
        <VerificationLockedCard
          title="Available Food Locked Until Admin Verification"
          description="For donor privacy and platform safety, active food listings and pickup addresses remain hidden while your Trust / NGO verification status is pending or inactive. Listings unlock automatically once an Admin approves your account."
          profilePath="/ngo/profile"
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food name, provider, or location..."
            className="w-full rounded-lg border border-[#D8DFDA] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'SURPLUS' | 'PLANNED')}
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Food Types</option>
          <option value="SURPLUS">Surplus Food</option>
          <option value="PLANNED">Planned Food</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleOffers.map((offer) => {
          const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
          const effectiveStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
          const donorOrg = getProviderOrg(offer.providerOrganisationId);
          return (
            <div
              key={offer.id}
              className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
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
                    <StatusBadge status={effectiveStatus} />
                  </div>
                </div>
                <h3 className="text-base font-bold text-navy-900">{offer.foodName}</h3>
                <p className="text-xs text-[#64716D]">{offer.description}</p>
                <div className="rounded-lg bg-[#F7F8F6] p-3 text-xs space-y-1">
                  <p>
                    Remaining Available:{' '}
                    <strong className="text-forest-800">
                      {remaining} {offer.quantityUnit}
                    </strong>{' '}
                    (of {offer.totalQuantity} total)
                  </p>
                  <p className="flex items-center gap-1 text-[#64716D]">
                    <Clock className="h-3.5 w-3.5" /> Prepared:{' '}
                    {formatDateTime(offer.preparationDatetime)}
                  </p>
                  <p className="flex items-center gap-1 text-rose-700 font-medium">
                    <Clock className="h-3.5 w-3.5" /> Consume By:{' '}
                    {formatDateTime(offer.lastConsumptionDatetime)}
                  </p>
                  <p className="flex items-center gap-1 text-[#64716D]">
                    <MapPin className="h-3.5 w-3.5" /> {offer.location}
                  </p>
                  <p className="text-[#46524E]">
                    Serving:{' '}
                    <span className="font-medium text-navy-900">
                      {formatServingArrangement(
                        offer.servingArrangement,
                        offer.servingArrangementOther,
                      )}
                    </span>
                  </p>
                </div>
                <FoodDistanceInfoCard
                  compact
                  providerName={getProviderName(offer.providerOrganisationId)}
                  providerDistrict={offer.district ?? donorOrg?.city}
                  providerLocation={offer.location}
                  ngoName={currentOrganisation.name}
                  ngoDistrict={currentOrganisation.city}
                  allowCrossDistrict={Boolean(offer.allowCrossDistrict)}
                  maxTransportDistanceKm={offer.maxTransportDistanceKm ?? null}
                />
                <DirectContactInfoBox
                  roleLabel="Donor Contact Details"
                  contactPerson={donorOrg?.contactPerson}
                  contactPhone={donorOrg?.contactPhone}
                  contactEmail={donorOrg?.contactEmail}
                  callPrompt="If you want, you can call the donor number directly to collect more details before requesting."
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailOffer(offer)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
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
                      className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0E5837]"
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

      {visibleOffers.length === 0 && (
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 text-center text-sm text-[#64716D]">
          No active non-expired food listings are currently available matching your filter.
        </div>
      )}

      {expiredOffers.length > 0 && (
        <div className="space-y-3 pt-2">
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              Expired Food Listings (Unavailable for Requests)
            </h2>
            <p className="text-xs text-[#64716D]">
              Food offers whose consume-by deadline has passed are automatically marked EXPIRED and cannot be requested.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {expiredOffers.map((offer) => {
              const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
              return (
                <div
                  key={offer.id}
                  className="overflow-hidden rounded-xl border border-rose-200 bg-[#F7F8F6]/80 shadow-[0_1px_2px_rgba(24,35,41,0.04)] opacity-90"
                >
                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#64716D]">
                        {getProviderName(offer.providerOrganisationId)}
                      </span>
                      <div className="flex gap-1.5">
                        <StatusBadge status={offer.foodType} />
                        <StatusBadge status="EXPIRED" />
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-navy-900">{offer.foodName}</h3>
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                      Expired — Consume-by deadline ({formatDateTime(offer.lastConsumptionDatetime)}) has passed. Remaining {remaining} {offer.quantityUnit} cannot be requested.
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailOffer(offer)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                      <button
                        type="button"
                        disabled
                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg bg-[#E5E9E6] px-3.5 py-1.5 text-xs font-semibold text-[#64716D]"
                      >
                        <Send className="h-3.5 w-3.5" /> Request Food (Expired)
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </>
      )}

      <Modal
        open={Boolean(detailOffer)}
        onClose={() => setDetailOffer(null)}
        title={detailOffer?.foodName ?? ''}
        subtitle={detailOffer ? getProviderName(detailOffer.providerOrganisationId) : undefined}
        maxWidth="lg"
      >
        {detailOffer && (
          <div className="space-y-4 text-sm">
            <p className="text-[#64716D]">{detailOffer.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-4 text-xs">
              <div>
                <span className="text-[#64716D]">Food Type / Meal</span>
                <p className="font-semibold">
                  {detailOffer.foodType} • {detailOffer.mealCategory}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">Remaining Quantity</span>
                <p className="font-bold text-forest-800">
                  {getFoodRemainingQuantity(detailOffer, state.foodDonationRequests)}{' '}
                  {detailOffer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">Prepared At</span>
                <p className="font-medium">{formatDateTime(detailOffer.preparationDatetime)}</p>
              </div>
              <div>
                <span className="text-[#64716D]">Last Consumption Deadline</span>
                <p className="font-medium text-rose-700">
                  {formatDateTime(detailOffer.lastConsumptionDatetime)}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-[#64716D]">Serving Arrangement</span>
                <p className="font-medium text-navy-900">
                  {formatServingArrangement(
                    detailOffer.servingArrangement,
                    detailOffer.servingArrangementOther,
                  )}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-[#64716D]">Dispatch Address</span>
                <p className="font-medium">{detailOffer.location}</p>
              </div>
            </div>
            <FoodDistanceInfoCard
              providerName={getProviderName(detailOffer.providerOrganisationId)}
              providerDistrict={
                detailOffer.district ?? getProviderOrg(detailOffer.providerOrganisationId)?.city
              }
              providerLocation={detailOffer.location}
              ngoName={currentOrganisation.name}
              ngoDistrict={currentOrganisation.city}
              allowCrossDistrict={Boolean(detailOffer.allowCrossDistrict)}
              maxTransportDistanceKm={detailOffer.maxTransportDistanceKm ?? null}
            />
            <DirectContactInfoBox
              roleLabel="Donor Contact Details"
              contactPerson={getProviderOrg(detailOffer.providerOrganisationId)?.contactPerson}
              contactPhone={getProviderOrg(detailOffer.providerOrganisationId)?.contactPhone}
              contactEmail={getProviderOrg(detailOffer.providerOrganisationId)?.contactEmail}
              callPrompt="If you want, you can call the donor number directly to collect more details before requesting."
            />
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
            <FoodDistanceInfoCard
              providerName={getProviderName(requestOffer.providerOrganisationId)}
              providerDistrict={
                requestOffer.district ?? getProviderOrg(requestOffer.providerOrganisationId)?.city
              }
              providerLocation={requestOffer.location}
              ngoName={currentOrganisation.name}
              ngoDistrict={currentOrganisation.city}
              allowCrossDistrict={Boolean(requestOffer.allowCrossDistrict)}
              maxTransportDistanceKm={requestOffer.maxTransportDistanceKm ?? null}
              title="Food Location & Distance Before Requesting"
            />
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Requested Quantity ({requestOffer.quantityUnit}) *
              </label>
              <input
                type="number"
                min={1}
                max={getFoodRemainingQuantity(requestOffer, state.foodDonationRequests)}
                required
                value={reqQty}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setReqQty(
                    parseNumericInput(e.target.value, {
                      max: getFoodRemainingQuantity(requestOffer, state.foodDonationRequests),
                    }),
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>

            {compatibleMyReqs.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Link to Existing Requirement (Optional)
                </label>
                <select
                  value={linkedReqId}
                  onChange={(e) => setLinkedReqId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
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
              <label className="block text-xs font-medium text-[#46524E]">Note for Provider</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder="Preferred receiving window or shelter note..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestOffer(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isFoodExpired(requestOffer) || requestOffer.status === 'CLOSED'}
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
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
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [catFilter, setCatFilter] = useState('ALL');
  const [requestOffer, setRequestOffer] = useState<GoodsDonation | null>(null);
  const [reqQty, setReqQty] = useState<NumericInputValue>(1);
  const [linkedReqId, setLinkedReqId] = useState('');
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getProviderOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getProviderName = (id: string) => getProviderOrg(id)?.name ?? id;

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

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOffer || typeof reqQty !== 'number' || reqQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createDonationRequest({
        donationId: requestOffer.id,
        requestedQuantity: reqQty,
        requestMessage: note,
        requirementId: linkedReqId || undefined,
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

      {!canDonate ? (
        <VerificationLockedCard
          title="Available Goods Locked Until Admin Verification"
          description="Active essential goods listings remain hidden while your Trust / NGO verification status is pending or inactive. Listings unlock automatically once an Admin approves your account."
          profilePath="/ngo/profile"
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCatFilter('ALL')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            catFilter === 'ALL' ? 'bg-[#126B43] text-white' : 'border border-[#E5E9E6] bg-white'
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
                ? 'bg-[#126B43] text-white'
                : 'border border-[#E5E9E6] bg-white text-[#46524E]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleGoods.map((offer) => {
          const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
          const donorOrg = getProviderOrg(offer.providerOrganisationId);
          return (
            <div
              key={offer.id}
              className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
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
                <p className="text-xs text-[#64716D]">{offer.description}</p>
                <div className="rounded-lg bg-[#F7F8F6] p-3 text-xs space-y-1">
                  <p>
                    Available:{' '}
                    <strong className="text-forest-800">
                      {remaining} {offer.quantityUnit}
                    </strong>{' '}
                    • Condition: <strong>{formatGoodsCondition(offer.condition)}</strong>
                  </p>
                  <p className="text-[#64716D]">{offer.location}</p>
                </div>
                <DirectContactInfoBox
                  roleLabel="Donor Contact Details"
                  contactPerson={donorOrg?.contactPerson}
                  contactPhone={donorOrg?.contactPhone}
                  contactEmail={donorOrg?.contactEmail}
                  callPrompt="If you want, you can call the donor number directly to collect more details before requesting."
                />
                {canDonate && (
                  <button
                    type="button"
                    onClick={() => {
                      setRequestOffer(offer);
                      setReqQty(Math.min(remaining, 25));
                      setLinkedReqId('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                  >
                    <Send className="h-3.5 w-3.5" /> Request Goods
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}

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
              <label className="block text-xs font-medium text-[#46524E]">
                Requested Quantity ({requestOffer.quantityUnit}) *
              </label>
              <input
                type="number"
                min={1}
                max={getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests)}
                required
                value={reqQty}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setReqQty(
                    parseNumericInput(e.target.value, {
                      max: getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests),
                    }),
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>

            {compatibleMyReqs.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Link to Existing Requirement (Optional)
                </label>
                <select
                  value={linkedReqId}
                  onChange={(e) => setLinkedReqId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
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
              <label className="block text-xs font-medium text-[#46524E]">Note</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestOffer(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={requestOffer.status === 'CLOSED'}
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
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
