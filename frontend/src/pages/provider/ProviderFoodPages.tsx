import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit2,
  Eye,
  MapPin,
  Plus,
  ShieldAlert,
  Utensils,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { EmptyState } from '../../components/common/EmptyState';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { FoodDonation, FoodType, FoodUnit, MealCategory } from '../../types';
import {
  FOOD_UNITS,
  formatDateTime,
  getFoodAllocatedQuantity,
  getFoodRemainingQuantity,
  MEAL_CATEGORIES,
} from '../../utils/format';

export const ProviderFoodDonationsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SURPLUS' | 'PLANNED'>('ALL');
  const [editItem, setEditItem] = useState<FoodDonation | null>(null);
  const [closeTarget, setCloseTarget] = useState<FoodDonation | null>(null);

  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState(1);
  const [editDesc, setEditDesc] = useState('');

  if (!currentOrganisation || !currentUser) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const myFood = state.foodDonations.filter(
    (f) =>
      f.providerOrganisationId === currentOrganisation.id &&
      (typeFilter === 'ALL' || f.foodType === typeFilter),
  );

  const openEdit = (f: FoodDonation) => {
    setEditItem(f);
    setEditName(f.foodName);
    setEditQty(f.totalQuantity);
    setEditDesc(f.description);
  };

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    const allocated = getFoodAllocatedQuantity(editItem.id, state.foodDonationRequests);
    if (editQty < allocated) return;
    const ok = runAction((s) =>
      pagirvuMockService.updateFoodOffer(s, currentUser.id, editItem.id, {
        foodName: editName.trim(),
        totalQuantity: editQty,
        description: editDesc.trim(),
      }),
    );
    if (ok) setEditItem(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Food Donations"
        description="Manage Surplus and Planned food offers, monitor remaining quantities, and review allocations."
        actions={
          canDonate && currentOrganisation.offersFood ? (
            <Link
              to="/provider/food-donations/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              <Plus className="h-4 w-4" /> Add Food Donation
            </Link>
          ) : undefined
        }
      />

      <OrgStatusGateBanner />

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'SURPLUS', 'PLANNED'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              typeFilter === t
                ? 'bg-forest-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {t === 'ALL' ? 'All Food Types' : `${t} Food`}
          </button>
        ))}
      </div>

      {myFood.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No food listings found"
          description="Publish a Surplus or Planned food donation listing to coordinate with verified NGOs."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {myFood.map((offer) => {
            const allocated = getFoodAllocatedQuantity(offer.id, state.foodDonationRequests);
            const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
            return (
              <div
                key={offer.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <img
                  src={offer.imageUrl || PAGIRVU_IMAGES.food}
                  alt={offer.foodName}
                  className="h-40 w-full object-cover"
                />
                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={offer.foodType} />
                        <StatusBadge status={offer.status} />
                      </div>
                      <h3 className="mt-2 text-base font-bold text-navy-900">{offer.foodName}</h3>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{offer.description}</p>
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                    <span>
                      Total: <strong>{offer.totalQuantity}</strong> {offer.quantityUnit}
                    </span>
                    <span>
                      Allocated: <strong>{allocated}</strong> • Left:{' '}
                      <strong className="text-forest-800">{remaining}</strong>
                    </span>
                    <span className="col-span-2 flex items-center gap-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" /> Best before:{' '}
                      {formatDateTime(offer.lastConsumptionDatetime)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      to={`/provider/food-donations/${offer.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Details
                    </Link>
                    {offer.status !== 'CLOSED' && offer.status !== 'EXPIRED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(offer)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setCloseTarget(offer)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Close Listing
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title="Edit Food Donation Listing"
        maxWidth="md"
      >
        <form onSubmit={handleEditSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Food Name *</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Total Quantity ({editItem?.quantityUnit}) *
            </label>
            <input
              type="number"
              min={
                editItem
                  ? Math.max(1, getFoodAllocatedQuantity(editItem.id, state.foodDonationRequests))
                  : 1
              }
              required
              value={editQty}
              onChange={(e) => setEditQty(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Description *</label>
            <textarea
              rows={3}
              required
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditItem(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={() =>
          closeTarget &&
          runAction((s) =>
            pagirvuMockService.updateFoodOffer(s, currentUser.id, closeTarget.id, {
              status: 'CLOSED',
            }),
          )
        }
        title="Close Food Listing?"
        message={`Close "${closeTarget?.foodName}"? Existing accepted allocations remain valid, but no new NGO requests can be made.`}
        confirmLabel="Close Listing"
        tone="danger"
      />
    </div>
  );
};

export const ProviderAddFoodPage: React.FC = () => {
  const { currentUser, currentOrganisation, runAction } = useDemoApp();
  const navigate = useNavigate();

  const [foodName, setFoodName] = useState('');
  const [description, setDescription] = useState('');
  const [foodType, setFoodType] = useState<FoodType>('SURPLUS');
  const [mealCategory, setMealCategory] = useState<MealCategory>('LUNCH');
  const [totalQuantity, setTotalQuantity] = useState(50);
  const [quantityUnit, setQuantityUnit] = useState<FoodUnit>('SERVINGS');
  const [estimatedServings, setEstimatedServings] = useState(50);
  const [preparationDatetime, setPreparationDatetime] = useState('2026-12-03T11:30');
  const [lastConsumptionDatetime, setLastConsumptionDatetime] = useState('2026-12-03T19:30');
  const [availabilityDate, setAvailabilityDate] = useState('2026-12-03');
  const [location, setLocation] = useState(currentOrganisation?.address ?? '');
  const [deliveryTime, setDeliveryTime] = useState('2026-12-03T14:00');
  const [safetyAccepted, setSafetyAccepted] = useState(true);
  const [error, setError] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE' &&
    currentOrganisation.offersFood;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!foodName.trim() || !description.trim() || !location.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    if (new Date(lastConsumptionDatetime) <= new Date(preparationDatetime)) {
      setError('Last-consumption deadline must be after preparation date/time.');
      return;
    }
    const ok = runAction((s) =>
      pagirvuMockService.createFoodOffer(s, currentUser.id, currentOrganisation.id, {
        foodName: foodName.trim(),
        description: description.trim(),
        foodType,
        mealCategory,
        totalQuantity,
        quantityUnit,
        estimatedServings,
        preparationDatetime,
        lastConsumptionDatetime,
        availabilityDate,
        location: location.trim(),
        deliveryTime,
        safetyDeclarationAccepted: safetyAccepted,
      }),
    );
    if (ok) navigate('/provider/food-donations');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add Food Donation Listing"
        description="Publish prepared Surplus Food or Planned Food suitable for human consumption."
      />
      <OrgStatusGateBanner />

      {!canDonate ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          Food listing creation requires an <strong>APPROVED</strong> and <strong>ACTIVE</strong>{' '}
          provider organisation with <strong>Offers Food</strong> enabled.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Food Name / Title *</label>
              <input
                type="text"
                required
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Steamed Rice, Sambar & Vegetable Curry Meals"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Food Type *</label>
              <select
                value={foodType}
                onChange={(e) => setFoodType(e.target.value as FoodType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="SURPLUS">Surplus Food (Prepared, Unserved)</option>
                <option value="PLANNED">Planned Food (Prepared for NGO)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Preparation &amp; Packaging Description *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Describe meal contents, allergen/veg info, and hygienic container packing..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">Meal Category *</label>
              <select
                value={mealCategory}
                onChange={(e) => setMealCategory(e.target.value as MealCategory)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {MEAL_CATEGORIES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Quantity *</label>
              <input
                type="number"
                min={1}
                required
                value={totalQuantity}
                onChange={(e) => setTotalQuantity(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Controlled Unit *</label>
              <select
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value as FoodUnit)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {FOOD_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Estimated Servings *
              </label>
              <input
                type="number"
                min={0}
                required
                value={estimatedServings}
                onChange={(e) => setEstimatedServings(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Preparation Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={preparationDatetime}
                onChange={(e) => setPreparationDatetime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Last-Consumption Deadline *
              </label>
              <input
                type="datetime-local"
                required
                value={lastConsumptionDatetime}
                onChange={(e) => setLastConsumptionDatetime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Direct Delivery Time *
              </label>
              <input
                type="datetime-local"
                required
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Availability Date *
              </label>
              <input
                type="date"
                required
                value={availabilityDate}
                onChange={(e) => setAvailabilityDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Pickup / Dispatch Location *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="space-y-2">
                <p>
                  <strong>Food Safety Responsibility Notice:</strong> Only prepared, unserved food
                  suitable for human consumption may be listed (uncooked groceries are excluded).
                  Providers retain legal responsibility for safe handling and direct delivery.
                </p>
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={safetyAccepted}
                    onChange={(e) => setSafetyAccepted(e.target.checked)}
                    className="h-4 w-4 rounded border-amber-400"
                  />
                  I confirm this food is unserved, hygienically packed, and suitable for human consumption.
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Link
              to="/provider/food-donations"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-forest-900 px-6 py-2 text-sm font-semibold text-white hover:bg-forest-800"
            >
              Publish Food Listing
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export const ProviderFoodDetailPage: React.FC = () => {
  const { id } = useParams();
  const { state } = useDemoApp();
  const offer = state.foodDonations.find((f) => f.id === id);

  if (!offer) {
    return (
      <div className="space-y-4">
        <Link
          to="/provider/food-donations"
          className="inline-flex items-center gap-1 text-sm font-medium text-forest-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Food Donations
        </Link>
        <p className="text-sm text-slate-600">Food donation listing not found.</p>
      </div>
    );
  }

  const reqs = state.foodDonationRequests.filter((r) => r.foodDonationId === offer.id);
  const allocated = getFoodAllocatedQuantity(offer.id, state.foodDonationRequests);
  const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);

  return (
    <div className="space-y-6">
      <Link
        to="/provider/food-donations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Food Donations
      </Link>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <img
            src={offer.imageUrl || PAGIRVU_IMAGES.food}
            alt={offer.foodName}
            className="h-64 w-full object-cover md:col-span-5 md:h-full"
          />
          <div className="p-6 md:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={offer.foodType} />
              <StatusBadge status={offer.status} />
            </div>
            <h1 className="text-2xl font-bold text-navy-900">{offer.foodName}</h1>
            <p className="text-sm text-slate-600">{offer.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-slate-500">Total Quantity</span>
                <p className="font-bold text-navy-900">
                  {offer.totalQuantity} {offer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Allocated</span>
                <p className="font-bold text-navy-900">
                  {allocated} {offer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Remaining Available</span>
                <p className="font-bold text-forest-800">
                  {remaining} {offer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-slate-500 flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Prepared
                </span>
                <p className="font-medium">{formatDateTime(offer.preparationDatetime)}</p>
              </div>
              <div>
                <span className="text-slate-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Consume By
                </span>
                <p className="font-medium text-rose-700">
                  {formatDateTime(offer.lastConsumptionDatetime)}
                </p>
              </div>
              <div>
                <span className="text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Location
                </span>
                <p className="font-medium">{offer.location}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-navy-900">
          NGO Allocations &amp; Requests Linked to This Offer ({reqs.length})
        </h2>
        {reqs.length === 0 ? (
          <p className="text-sm text-slate-500">No requests linked yet.</p>
        ) : (
          <div className="space-y-3">
            {reqs.map((r) => {
              const ngo = state.organisations.find((o) => o.id === r.ngoOrganisationId);
              const batches = state.foodHandovers.filter((h) => h.foodDonationRequestId === r.id);
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5 text-xs"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{ngo?.name}</p>
                    <p className="text-slate-600">
                      Initiated by {r.initiatedBy} • Proposed: {r.proposedQuantity}{' '}
                      {offer.quantityUnit}
                      {r.agreedQuantity ? ` • Agreed: ${r.agreedQuantity} ${offer.quantityUnit}` : ''}
                    </p>
                    <p className="text-slate-500">
                      Handover Batches: {batches.length}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
