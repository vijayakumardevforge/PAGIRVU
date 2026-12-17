import React, { useState } from 'react';
import { ClipboardList, MapPin, Send } from 'lucide-react';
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
import { FoodRequirement, GoodsRequirement } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatDate,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
  isFoodExpired,
  NumericInputValue,
  parseNumericInput,
} from '../../utils/format';

export const ProviderNgoRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [catTab, setCatTab] = useState<'FOOD' | 'GOODS'>('FOOD');
  const [locationFilter, setLocationFilter] = useState('');

  const [respondFoodReq, setRespondFoodReq] = useState<FoodRequirement | null>(null);
  const [respondGoodsReq, setRespondGoodsReq] = useState<GoodsRequirement | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [proposedQty, setProposedQty] = useState<NumericInputValue>(1);
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getNgoOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getNgoName = (id: string) => getNgoOrg(id)?.name ?? id;

  const myCompatibleFoodOffers = respondFoodReq
    ? state.foodDonations.filter(
        (f) =>
          f.providerOrganisationId === currentOrganisation.id &&
          f.quantityUnit === respondFoodReq.quantityUnit &&
          f.status !== 'CLOSED' &&
          !isFoodExpired(f) &&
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

  const handleFoodRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondFoodReq || !selectedOfferId || typeof proposedQty !== 'number' || proposedQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.respondToRequirement(respondFoodReq.id, {
        donationId: selectedOfferId,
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

  const handleGoodsRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondGoodsReq || !selectedOfferId || typeof proposedQty !== 'number' || proposedQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.respondToRequirement(respondGoodsReq.id, {
        donationId: selectedOfferId,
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

      {!canDonate ? (
        <VerificationLockedCard
          title="NGO Requirements Locked Until Admin Verification"
          description="Published NGO requirements remain hidden while your Provider verification status is pending or inactive. You can view and respond to requirements once an Admin approves your account."
          profilePath="/provider/profile"
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCatTab('FOOD')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              catTab === 'FOOD'
                ? 'bg-[#126B43] text-white'
                : 'border border-[#E5E9E6] bg-white text-[#46524E]'
            }`}
          >
            Food Requirements ({state.foodRequirements.length})
          </button>
          <button
            type="button"
            onClick={() => setCatTab('GOODS')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              catTab === 'GOODS'
                ? 'bg-[#126B43] text-white'
                : 'border border-[#E5E9E6] bg-white text-[#46524E]'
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
          className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-xs"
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
            .sort((a, b) => {
              const ngoOrgA = getNgoOrg(a.ngoOrganisationId);
              const ngoOrgB = getNgoOrg(b.ngoOrganisationId);
              const distA = estimateFoodDistanceBetweenDistricts(
                currentOrganisation.city,
                ngoOrgA?.city ?? a.location,
                {
                  providerLat: currentOrganisation.latitude ?? null,
                  providerLon: currentOrganisation.longitude ?? null,
                  ngoLat: ngoOrgA?.latitude ?? null,
                  ngoLon: ngoOrgA?.longitude ?? null,
                },
              );
              const distB = estimateFoodDistanceBetweenDistricts(
                currentOrganisation.city,
                ngoOrgB?.city ?? b.location,
                {
                  providerLat: currentOrganisation.latitude ?? null,
                  providerLon: currentOrganisation.longitude ?? null,
                  ngoLat: ngoOrgB?.latitude ?? null,
                  ngoLon: ngoOrgB?.longitude ?? null,
                },
              );
              if (distA.isSameDistrict !== distB.isSameDistrict) {
                return distA.isSameDistrict ? -1 : 1;
              }
              return (distA.distanceKm ?? 9999) - (distB.distanceKm ?? 9999);
            })
            .map((req) => {
              const ngoOrg = getNgoOrg(req.ngoOrganisationId);
              return (
              <div
                key={req.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3"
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
                <p className="text-xs text-[#64716D]">{req.notes}</p>
                <div className="flex flex-wrap gap-3 text-xs text-[#64716D]">
                  <span>
                    Needed: <strong>{req.requiredQuantity} {req.quantityUnit}</strong>
                  </span>
                  <span>Meal: {req.mealCategory}</span>
                  <span>Date: {formatDate(req.requiredDate)}</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {req.location}
                  </span>
                </div>
                <FoodDistanceInfoCard
                  compact
                  providerName={currentOrganisation.name}
                  providerDistrict={currentOrganisation.city}
                  providerLatitude={currentOrganisation.latitude ?? null}
                  providerLongitude={currentOrganisation.longitude ?? null}
                  ngoName={getNgoName(req.ngoOrganisationId)}
                  ngoDistrict={ngoOrg?.city ?? req.location}
                  ngoLatitude={ngoOrg?.latitude ?? null}
                  ngoLongitude={ngoOrg?.longitude ?? null}
                />
                <DirectContactInfoBox
                  roleLabel="Trust / NGO Contact Details"
                  contactPerson={ngoOrg?.contactPerson}
                  contactPhone={ngoOrg?.contactPhone}
                  contactEmail={ngoOrg?.contactEmail}
                  callPrompt="If you want, you can call the trust number directly to collect more details before responding."
                />
                {canDonate && currentOrganisation.offersFood && req.status !== 'CLOSED' && req.status !== 'FULFILLED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRespondFoodReq(req);
                      setProposedQty(req.requiredQuantity);
                      setSelectedOfferId('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
                  >
                    <Send className="h-3.5 w-3.5" /> Respond with Food Listing
                  </button>
                )}
              </div>
              );
            })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.goodsRequirements
            .filter(
              (r) =>
                !locationFilter.trim() ||
                r.location.toLowerCase().includes(locationFilter.trim().toLowerCase()),
            )
            .map((req) => {
              const ngoOrg = getNgoOrg(req.ngoOrganisationId);
              return (
              <div
                key={req.id}
                className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3"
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
                <p className="text-xs text-[#64716D]">{req.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-[#64716D]">
                  <span>
                    Needed: <strong>{req.requiredQuantity} {req.quantityUnit}</strong>
                  </span>
                  <span>Category: {req.category}</span>
                  <span>Needed By: {formatDate(req.requiredByDate)}</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {req.location}
                  </span>
                </div>
                <DirectContactInfoBox
                  roleLabel="Trust / NGO Contact Details"
                  contactPerson={ngoOrg?.contactPerson}
                  contactPhone={ngoOrg?.contactPhone}
                  contactEmail={ngoOrg?.contactEmail}
                  callPrompt="If you want, you can call the trust number directly to collect more details before responding."
                />
                {canDonate && currentOrganisation.offersGoods && req.status !== 'CLOSED' && req.status !== 'FULFILLED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRespondGoodsReq(req);
                      setProposedQty(req.requiredQuantity);
                      setSelectedOfferId('');
                    }}
                    className="pg-btn-primary px-3.5 py-2 text-[12px]"
                  >
                    <Send className="h-3.5 w-3.5" /> Respond with Goods Listing
                  </button>
                )}
              </div>
              );
            })}
        </div>
      )}
        </>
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
          {respondFoodReq && (
            <FoodDistanceInfoCard
              providerName={currentOrganisation.name}
              providerDistrict={currentOrganisation.city}
              providerLatitude={currentOrganisation.latitude ?? null}
              providerLongitude={currentOrganisation.longitude ?? null}
              ngoName={getNgoName(respondFoodReq.ngoOrganisationId)}
              ngoDistrict={getNgoOrg(respondFoodReq.ngoOrganisationId)?.city ?? respondFoodReq.location}
              ngoLatitude={getNgoOrg(respondFoodReq.ngoOrganisationId)?.latitude ?? null}
              ngoLongitude={getNgoOrg(respondFoodReq.ngoOrganisationId)?.longitude ?? null}
            />
          )}
          {myCompatibleFoodOffers.length === 0 ? (
            <p className="rounded-lg border border-[#F6DFB0] bg-[#FFF0D2] p-3 text-[12px] text-[#94600A]">
              No active food listings match unit <strong>{respondFoodReq?.quantityUnit}</strong> with
              remaining capacity. Publish a compatible food listing first.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-[12px] font-medium text-[#182329]">
                  Select Published Food Listing *
                </label>
                <select
                  required
                  value={selectedOfferId}
                  onChange={(e) => setSelectedOfferId(e.target.value)}
                  className="pg-select mt-1"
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
                <label className="block text-[12px] font-medium text-[#182329]">
                  Proposed Quantity ({respondFoodReq?.quantityUnit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={proposedQty}
                  onKeyDown={blockInvalidIntegerKeys}
                  onChange={(e) =>
                    setProposedQty(parseNumericInput(e.target.value, { max: 100000 }))
                  }
                  className="pg-input mt-1"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#182329]">Response Note</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="pg-textarea mt-1"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRespondFoodReq(null)}
                  className="pg-btn-secondary text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pg-btn-primary text-[12px]"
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
            <p className="rounded-lg border border-[#F6DFB0] bg-[#FFF0D2] p-3 text-[12px] text-[#94600A]">
              No active goods listings match unit <strong>{respondGoodsReq?.quantityUnit}</strong>{' '}
              with remaining capacity.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-[12px] font-medium text-[#182329]">
                  Select Published Goods Listing *
                </label>
                <select
                  required
                  value={selectedOfferId}
                  onChange={(e) => setSelectedOfferId(e.target.value)}
                  className="pg-select mt-1"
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
                <label className="block text-[12px] font-medium text-[#182329]">
                  Proposed Quantity ({respondGoodsReq?.quantityUnit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={proposedQty}
                  onKeyDown={blockInvalidIntegerKeys}
                  onChange={(e) =>
                    setProposedQty(parseNumericInput(e.target.value, { max: 100000 }))
                  }
                  className="pg-input mt-1"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#182329]">Response Note</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="pg-textarea mt-1"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRespondGoodsReq(null)}
                  className="pg-btn-secondary text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pg-btn-primary text-[12px]"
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
