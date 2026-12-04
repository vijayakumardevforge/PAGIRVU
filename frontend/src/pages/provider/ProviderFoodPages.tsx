import React, { useMemo, useState } from 'react';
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
  getEffectiveFoodStatus,
  getFoodAllocatedQuantity,
  getFoodRemainingQuantity,
  MEAL_CATEGORIES,
  toDateInputValue,
  toDateTimeInputValue,
} from '../../utils/format';

export const ProviderFoodDonationsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAction } = useDemoApp();
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SURPLUS' | 'PLANNED'>('ALL');
  const [editItem, setEditItem] = useState<FoodDonation | null>(null);
  const [closeTarget, setCloseTarget] = useState<FoodDonation | null>(null);
  const [editError, setEditError] = useState('');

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
    setEditError('');
    setEditItem(f);
  };

  const handleEditSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editItem) return;
    setEditError('');
    const fd = new FormData(e.currentTarget);
    const foodName = String(fd.get('foodName') ?? '').trim();
    const totalQuantity = Number(fd.get('totalQuantity'));
    const description = String(fd.get('description') ?? '').trim();
    const preparationDatetime = String(fd.get('preparationDatetime') ?? '').trim();
    const lastConsumptionDatetime = String(fd.get('lastConsumptionDatetime') ?? '').trim();
    const deliveryTime = String(fd.get('deliveryTime') ?? '').trim();
    const availabilityDate = String(fd.get('availabilityDate') ?? '').trim();

    if (
      !foodName ||
      !description ||
      !preparationDatetime ||
      !lastConsumptionDatetime ||
      !deliveryTime ||
      !availabilityDate
    ) {
      setEditError('Please fill in all required listing and date/time fields.');
      return;
    }

    const allocated = getFoodAllocatedQuantity(editItem.id, state.foodDonationRequests);
    if (!Number.isFinite(totalQuantity) || totalQuantity < Math.max(1, allocated)) {
      setEditError(`Total quantity must be at least ${Math.max(1, allocated)} ${editItem.quantityUnit}.`);
      return;
    }

    const prepDate = new Date(preparationDatetime);
    const consumeDate = new Date(lastConsumptionDatetime);
    if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
      setEditError('Please provide valid preparation and consume-by dates.');
      return;
    }
    if (consumeDate.getTime() <= prepDate.getTime()) {
      setEditError('Last-consumption deadline must be after preparation date/time.');
      return;
    }

    const ok = runAction((s) =>
      pagirvuMockService.updateFoodOffer(s, currentUser.id, editItem.id, {
        foodName,
        totalQuantity,
        description,
        preparationDatetime,
        lastConsumptionDatetime,
        deliveryTime,
        availabilityDate,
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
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
                ? 'bg-[#126B43] text-white'
                : 'border border-[#E5E9E6] bg-white text-[#46524E]'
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
            const effectiveStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
            return (
              <div
                key={offer.id}
                className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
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
                        <StatusBadge status={effectiveStatus} />
                      </div>
                      <h3 className="mt-2 text-base font-bold text-navy-900">{offer.foodName}</h3>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#64716D]">{offer.description}</p>
                  {effectiveStatus === 'EXPIRED' && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                      Consume-by deadline passed. This listing is EXPIRED and blocked from new requests, acceptance, and handovers.
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F7F8F6] p-3 text-xs">
                    <span>
                      Total: <strong>{offer.totalQuantity}</strong> {offer.quantityUnit}
                    </span>
                    <span>
                      Allocated: <strong>{allocated}</strong> • Left:{' '}
                      <strong className="text-forest-800">{remaining}</strong>
                    </span>
                    <span className="col-span-2 flex items-center gap-1 text-[#64716D]">
                      <Calendar className="h-3.5 w-3.5" /> Prepared:{' '}
                      {formatDateTime(offer.preparationDatetime)}
                    </span>
                    <span className="col-span-2 flex items-center gap-1 text-rose-700 font-medium">
                      <Clock className="h-3.5 w-3.5" /> Consume by:{' '}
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
                    {effectiveStatus !== 'CLOSED' && effectiveStatus !== 'EXPIRED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(offer)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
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
        maxWidth="lg"
      >
        {editItem && (
          <form key={editItem.id} onSubmit={handleEditSave} className="space-y-4">
            {editError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {editError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">Food Name *</label>
                <input
                  name="foodName"
                  type="text"
                  required
                  defaultValue={editItem.foodName}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Total Quantity ({editItem.quantityUnit}) *
                </label>
                <input
                  name="totalQuantity"
                  type="number"
                  min={Math.max(1, getFoodAllocatedQuantity(editItem.id, state.foodDonationRequests))}
                  required
                  defaultValue={editItem.totalQuantity}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Preparation Date &amp; Time *
                </label>
                <input
                  name="preparationDatetime"
                  type="datetime-local"
                  required
                  defaultValue={toDateTimeInputValue(editItem.preparationDatetime)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Last-Consumption Deadline *
                </label>
                <input
                  name="lastConsumptionDatetime"
                  type="datetime-local"
                  required
                  defaultValue={toDateTimeInputValue(editItem.lastConsumptionDatetime)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Direct Delivery Time *
                </label>
                <input
                  name="deliveryTime"
                  type="datetime-local"
                  required
                  defaultValue={toDateTimeInputValue(editItem.deliveryTime)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  Availability Date *
                </label>
                <input
                  name="availabilityDate"
                  type="date"
                  required
                  defaultValue={toDateInputValue(editItem.availabilityDate)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Description *</label>
              <textarea
                name="description"
                rows={3}
                required
                defaultValue={editItem.description}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditItem(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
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

  const initialDates = useMemo(() => {
    const now = new Date();
    const delivery = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const consumeBy = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    return {
      preparationDatetime: toDateTimeInputValue(now),
      lastConsumptionDatetime: toDateTimeInputValue(consumeBy),
      deliveryTime: toDateTimeInputValue(delivery),
      availabilityDate: toDateInputValue(now),
    };
  }, []);

  const [safetyAccepted, setSafetyAccepted] = useState(true);
  const [error, setError] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE' &&
    currentOrganisation.offersFood;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const fd = new FormData(e.currentTarget);
    const foodName = String(fd.get('foodName') ?? '').trim();
    const description = String(fd.get('description') ?? '').trim();
    const foodType = String(fd.get('foodType') ?? 'SURPLUS') as FoodType;
    const mealCategory = String(fd.get('mealCategory') ?? 'LUNCH') as MealCategory;
    const totalQuantity = Number(fd.get('totalQuantity'));
    const quantityUnit = String(fd.get('quantityUnit') ?? 'SERVINGS') as FoodUnit;
    const estimatedServings = Number(fd.get('estimatedServings'));
    const preparationDatetime = String(fd.get('preparationDatetime') ?? '').trim();
    const lastConsumptionDatetime = String(fd.get('lastConsumptionDatetime') ?? '').trim();
    const availabilityDate = String(fd.get('availabilityDate') ?? '').trim();
    const location = String(fd.get('location') ?? '').trim();
    const deliveryTime = String(fd.get('deliveryTime') ?? '').trim();

    if (
      !foodName ||
      !description ||
      !location ||
      !preparationDatetime ||
      !lastConsumptionDatetime ||
      !availabilityDate ||
      !deliveryTime
    ) {
      setError('Please complete all required fields and date/time values.');
      return;
    }
    const prepDate = new Date(preparationDatetime);
    const consumeDate = new Date(lastConsumptionDatetime);
    if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
      setError('Please enter valid preparation and last-consumption dates.');
      return;
    }
    if (consumeDate.getTime() <= prepDate.getTime()) {
      setError('Last-consumption deadline must be after preparation date/time.');
      return;
    }
    if (consumeDate.getTime() <= Date.now()) {
      setError('Last-consumption deadline must be in the future; expired food cannot be listed.');
      return;
    }
    const ok = runAction((s) =>
      pagirvuMockService.createFoodOffer(s, currentUser.id, currentOrganisation.id, {
        foodName,
        description,
        foodType,
        mealCategory,
        totalQuantity,
        quantityUnit,
        estimatedServings,
        preparationDatetime,
        lastConsumptionDatetime,
        availabilityDate,
        location,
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
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-5"
        >
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#46524E]">Food Name / Title *</label>
              <input
                name="foodName"
                type="text"
                required
                defaultValue=""
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder="e.g., Steamed Rice, Sambar & Vegetable Curry Meals"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Food Type *</label>
              <select
                name="foodType"
                defaultValue="SURPLUS"
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                <option value="SURPLUS">Surplus Food (Prepared, Unserved)</option>
                <option value="PLANNED">Planned Food (Prepared for NGO)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              Preparation &amp; Packaging Description *
            </label>
            <textarea
              name="description"
              rows={3}
              required
              defaultValue=""
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder="Describe meal contents, allergen/veg info, and hygienic container packing..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Meal Category *</label>
              <select
                name="mealCategory"
                defaultValue="LUNCH"
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {MEAL_CATEGORIES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Quantity *</label>
              <input
                name="totalQuantity"
                type="number"
                min={1}
                required
                defaultValue={50}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Controlled Unit *</label>
              <select
                name="quantityUnit"
                defaultValue="SERVINGS"
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {FOOD_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Estimated Servings *
              </label>
              <input
                name="estimatedServings"
                type="number"
                min={0}
                required
                defaultValue={50}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Preparation Date &amp; Time *
              </label>
              <input
                name="preparationDatetime"
                type="datetime-local"
                required
                defaultValue={initialDates.preparationDatetime}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Last-Consumption Deadline *
              </label>
              <input
                name="lastConsumptionDatetime"
                type="datetime-local"
                required
                defaultValue={initialDates.lastConsumptionDatetime}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Direct Delivery Time *
              </label>
              <input
                name="deliveryTime"
                type="datetime-local"
                required
                defaultValue={initialDates.deliveryTime}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Availability Date *
              </label>
              <input
                name="availabilityDate"
                type="date"
                required
                defaultValue={initialDates.availabilityDate}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#46524E]">
                Pickup / Dispatch Location *
              </label>
              <input
                name="location"
                type="text"
                required
                defaultValue={currentOrganisation?.address ?? ''}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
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
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-sm font-medium text-[#46524E]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0E5837]"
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
        <p className="text-sm text-[#64716D]">Food donation listing not found.</p>
      </div>
    );
  }

  const reqs = state.foodDonationRequests.filter((r) => r.foodDonationId === offer.id);
  const allocated = getFoodAllocatedQuantity(offer.id, state.foodDonationRequests);
  const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
  const effectiveStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);

  return (
    <div className="space-y-6">
      <Link
        to="/provider/food-donations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Food Donations
      </Link>

      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <img
            src={offer.imageUrl || PAGIRVU_IMAGES.food}
            alt={offer.foodName}
            className="h-64 w-full object-cover md:col-span-5 md:h-full"
          />
          <div className="p-6 md:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={offer.foodType} />
              <StatusBadge status={effectiveStatus} />
            </div>
            <h1 className="text-2xl font-bold text-navy-900">{offer.foodName}</h1>
            <p className="text-sm text-[#64716D]">{offer.description}</p>
            {effectiveStatus === 'EXPIRED' && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                This food listing has passed its consume-by deadline and is EXPIRED. New NGO requests, acceptances, and handover dispatches are blocked.
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-[#64716D]">Total Quantity</span>
                <p className="font-bold text-navy-900">
                  {offer.totalQuantity} {offer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">Allocated</span>
                <p className="font-bold text-navy-900">
                  {allocated} {offer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">Remaining Available</span>
                <p className="font-bold text-forest-800">
                  {remaining} {offer.quantityUnit}
                </p>
              </div>
              <div>
                <span className="text-[#64716D] flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Prepared
                </span>
                <p className="font-medium">{formatDateTime(offer.preparationDatetime)}</p>
              </div>
              <div>
                <span className="text-[#64716D] flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Consume By
                </span>
                <p className="font-medium text-rose-700">
                  {formatDateTime(offer.lastConsumptionDatetime)}
                </p>
              </div>
              <div>
                <span className="text-[#64716D] flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Location
                </span>
                <p className="font-medium">{offer.location}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <h2 className="mb-3 text-base font-semibold text-navy-900">
          NGO Allocations &amp; Requests Linked to This Offer ({reqs.length})
        </h2>
        {reqs.length === 0 ? (
          <p className="text-sm text-[#64716D]">No requests linked yet.</p>
        ) : (
          <div className="space-y-3">
            {reqs.map((r) => {
              const ngo = state.organisations.find((o) => o.id === r.ngoOrganisationId);
              const batches = state.foodHandovers.filter((h) => h.foodDonationRequestId === r.id);
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] p-3.5 text-xs"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{ngo?.name}</p>
                    <p className="text-[#64716D]">
                      Initiated by {r.initiatedBy} • Proposed: {r.proposedQuantity}{' '}
                      {offer.quantityUnit}
                      {r.agreedQuantity ? ` • Agreed: ${r.agreedQuantity} ${offer.quantityUnit}` : ''}
                    </p>
                    <p className="text-[#64716D]">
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
