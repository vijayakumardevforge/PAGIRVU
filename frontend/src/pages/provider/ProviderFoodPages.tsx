import React, { useEffect, useMemo, useState } from 'react';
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
import {
  FoodDistanceInfoCard,
  ProviderDistrictProximityCard,
} from '../../components/common/FoodDistanceInfoCard';
import {
  AddressCheckBanner,
  LocationPickerMap,
} from '../../components/maps/PagirvuMapComponents';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { FoodDonation, FoodType, MealCategory, ServingArrangement } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatDateTime,
  formatServingArrangement,
  getEffectiveFoodStatus,
  getFoodAllocatedQuantity,
  getFoodRemainingQuantity,
  MEAL_CATEGORIES,
  NumericInputValue,
  parseNumericInput,
  SERVING_ARRANGEMENT_OPTIONS,
  toDateInputValue,
  toDateTimeInputValue,
} from '../../utils/format';
import {
  getMealWindowSpec,
  isMealSlotPassedForDate,
} from '../../utils/mealTiming';
import { getIstDateStr, getServerNow } from '../../utils/serverTime';

interface ServingArrangementSelectorProps {
  value: ServingArrangement | '';
  otherValue: string;
  onChange: (next: ServingArrangement) => void;
  onOtherChange: (next: string) => void;
}

const ServingArrangementSelector: React.FC<ServingArrangementSelectorProps> = ({
  value,
  otherValue,
  onChange,
  onOtherChange,
}) => (
  <div className="space-y-2.5">
    <label className="block text-xs font-medium text-[#46524E]">
      How will the food be served to beneficiaries? *
    </label>
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {SERVING_ARRANGEMENT_OPTIONS.map((opt) => {
        const selected = value === opt.value;
        return (
          <label
            key={opt.value}
            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
              selected
                ? 'border-[#126B43] bg-[#F2FAF5] ring-1 ring-[#126B43]/20'
                : 'border-[#D8DFDA] bg-white hover:border-[#9DB5A9]'
            }`}
          >
            <input
              type="radio"
              name="servingArrangement"
              value={opt.value}
              checked={selected}
              onChange={() => {
                onChange(opt.value);
                if (opt.value !== 'OTHER') {
                  onOtherChange('');
                }
              }}
              className="mt-0.5 h-4 w-4 accent-[#126B43]"
            />
            <span className="space-y-0.5 text-xs">
              <span className="block font-semibold text-[#182329]">{opt.label}</span>
              <span className="block text-[#64716D] leading-snug">{opt.description}</span>
            </span>
          </label>
        );
      })}
    </div>

    {value === 'OTHER' && (
      <div className="pt-1">
        <label className="block text-xs font-medium text-[#46524E]">
          Describe Serving Arrangement *
        </label>
        <textarea
          name="servingArrangementOther"
          rows={2}
          required
          value={otherValue}
          onChange={(e) => onOtherChange(e.target.value)}
          className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
          placeholder="Describe how the food will be served or handed over..."
        />
      </div>
    )}
  </div>
);

export const ProviderFoodDonationsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SURPLUS' | 'PLANNED'>('ALL');
  const [editItem, setEditItem] = useState<FoodDonation | null>(null);
  const [closeTarget, setCloseTarget] = useState<FoodDonation | null>(null);
  const [editTotalQty, setEditTotalQty] = useState<NumericInputValue>(1);
  const [editError, setEditError] = useState('');
  const [editServingArrangement, setEditServingArrangement] = useState<ServingArrangement>('READY_TO_SERVE');
  const [editServingArrangementOther, setEditServingArrangementOther] = useState('');
  const [editAllowCrossDistrict, setEditAllowCrossDistrict] = useState(false);
  const [editMaxKm, setEditMaxKm] = useState<NumericInputValue>(50);
  const [editLocation, setEditLocation] = useState('');
  const [editLatitude, setEditLatitude] = useState<number | null>(null);
  const [editLongitude, setEditLongitude] = useState<number | null>(null);
  const [editAutoDetected, setEditAutoDetected] = useState(false);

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
    setEditTotalQty(f.totalQuantity);
    setEditServingArrangement(f.servingArrangement ?? 'READY_TO_SERVE');
    setEditServingArrangementOther(f.servingArrangementOther ?? '');
    setEditAllowCrossDistrict(Boolean(f.allowCrossDistrict));
    setEditMaxKm(f.maxTransportDistanceKm ?? 50);
    setEditLocation(f.location ?? currentOrganisation.address ?? '');
    setEditLatitude(f.latitude ?? currentOrganisation.latitude ?? null);
    setEditLongitude(f.longitude ?? currentOrganisation.longitude ?? null);
    setEditAutoDetected(false);
  };

  const handleEditSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editItem) return;
    setEditError('');
    const fd = new FormData(e.currentTarget);
    const foodName = String(fd.get('foodName') ?? '').trim();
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
    if (editServingArrangement === 'OTHER' && !editServingArrangementOther.trim()) {
      setEditError('Please describe the serving arrangement when Other is selected.');
      return;
    }
    if (
      editAllowCrossDistrict &&
      (typeof editMaxKm !== 'number' || !Number.isFinite(editMaxKm) || editMaxKm < 1 || editMaxKm > 1000)
    ) {
      setEditError('Please enter a valid transport distance between 1 and 1000 km.');
      return;
    }

    const allocated = getFoodAllocatedQuantity(editItem.id, state.foodDonationRequests);
    if (
      typeof editTotalQty !== 'number' ||
      !Number.isFinite(editTotalQty) ||
      editTotalQty < Math.max(1, allocated) ||
      editTotalQty > 100000
    ) {
      setEditError(
        `Total quantity must be between ${Math.max(1, allocated)} and 100,000 ${editItem.quantityUnit}.`,
      );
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

    if (!editLocation.trim()) {
      setEditError('Please enter the food pickup / dispatch address.');
      return;
    }

    const hadPinned = editItem.latitude != null && editItem.longitude != null;
    const clearCoordinates = hadPinned && (editLatitude == null || editLongitude == null);

    const ok = await runAsyncAction(() =>
      pagirvuApiService.updateFoodOffer(editItem.id, {
        foodName,
        totalQuantity: editTotalQty,
        description,
        location: editLocation.trim(),
        latitude: editLatitude,
        longitude: editLongitude,
        clearCoordinates,
        preparationDatetime,
        lastConsumptionDatetime,
        deliveryTime,
        servingArrangement: editServingArrangement,
        servingArrangementOther:
          editServingArrangement === 'OTHER' ? editServingArrangementOther.trim() : undefined,
        allowCrossDistrict: editAllowCrossDistrict,
        maxTransportDistanceKm:
          editAllowCrossDistrict && typeof editMaxKm === 'number' ? editMaxKm : null,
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
                    <span className="col-span-2 text-[#46524E]">
                      Serving:{' '}
                      <strong className="text-navy-900">
                        {formatServingArrangement(
                          offer.servingArrangement,
                          offer.servingArrangementOther,
                        )}
                      </strong>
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
                  max={100000}
                  required
                  value={editTotalQty}
                  onKeyDown={blockInvalidIntegerKeys}
                  onChange={(e) =>
                    setEditTotalQty(parseNumericInput(e.target.value, { max: 100000 }))
                  }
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
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                Pickup / Dispatch Address *
              </label>
              <input
                name="editLocation"
                type="text"
                required
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
              <AddressCheckBanner visible={editAutoDetected} />
            </div>
            <LocationPickerMap
              district={editItem.district ?? currentOrganisation.city}
              districtLocked
              latitude={editLatitude}
              longitude={editLongitude}
              onChange={(lat, lon) => {
                setEditLatitude(lat);
                setEditLongitude(lon);
                if (lat == null || lon == null) {
                  setEditAutoDetected(false);
                }
              }}
              currentAddress={editLocation}
              onAddressDetected={(addr) => {
                setEditLocation(addr);
                setEditAutoDetected(true);
              }}
              orgSavedCoords={{
                latitude: currentOrganisation.latitude,
                longitude: currentOrganisation.longitude,
              }}
              title="Food Pickup Map Pin (Optional)"
              subtitle='Update pickup pin with "Use Current Location" or drag the marker.'
              pinLabel="Food Pickup Pin"
              heightClass="h-48"
            />
            <ServingArrangementSelector
              value={editServingArrangement}
              otherValue={editServingArrangementOther}
              onChange={setEditServingArrangement}
              onOtherChange={setEditServingArrangementOther}
            />
            <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3.5 space-y-2.5 text-xs">
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  checked={editAllowCrossDistrict}
                  onChange={(e) => setEditAllowCrossDistrict(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#126B43]"
                />
                <span>
                  <strong className="text-[#182329]">
                    Also share with NGOs in nearby districts
                  </strong>
                  <span className="block text-[#64716D]">
                    Unchecked = visible to {editItem.district ?? currentOrganisation.city} NGOs only.
                  </span>
                </span>
              </label>
              {editAllowCrossDistrict && (
                <div>
                  <label className="block font-medium text-[#182329]">
                    Maximum transport distance you are OK with (km) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    placeholder="1–1000"
                    value={editMaxKm}
                    onKeyDown={blockInvalidIntegerKeys}
                    onChange={(e) => setEditMaxKm(parseNumericInput(e.target.value, { max: 1000 }))}
                    className="mt-1 w-40 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              )}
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
        onConfirm={() => {
          if (closeTarget) {
            void runAsyncAction(() =>
              pagirvuApiService.updateFoodOffer(closeTarget.id, { status: 'CLOSED' }),
            );
          }
        }}
        title="Close Food Listing?"
        message={`Close "${closeTarget?.foodName}"? Existing accepted allocations remain valid, but no new NGO requests can be made.`}
        confirmLabel="Close Listing"
        tone="danger"
      />
    </div>
  );
};

export const ProviderAddFoodPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const navigate = useNavigate();

  const initialDates = useMemo(() => {
    const now = getServerNow();
    const delivery = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const consumeBy = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    return {
      preparationDatetime: toDateTimeInputValue(now),
      lastConsumptionDatetime: toDateTimeInputValue(consumeBy),
      deliveryTime: toDateTimeInputValue(delivery),
      availabilityDate: getIstDateStr(now),
    };
  }, []);

  const [safetyAccepted, setSafetyAccepted] = useState(true);
  const [mealCategory, setMealCategory] = useState<MealCategory>('LUNCH');
  const [estimatedServings, setEstimatedServings] = useState<NumericInputValue>(50);
  const [availabilityDate, setAvailabilityDate] = useState(initialDates.availabilityDate);
  const [staleMealFreshConfirmed, setStaleMealFreshConfirmed] = useState(false);
  const [servingArrangement, setServingArrangement] = useState<ServingArrangement | ''>('');
  const [servingArrangementOther, setServingArrangementOther] = useState('');
  const [allowCrossDistrict, setAllowCrossDistrict] = useState(false);
  const [maxTransportDistanceKm, setMaxTransportDistanceKm] = useState<NumericInputValue>(50);
  const [pickupLocation, setPickupLocation] = useState(currentOrganisation?.address ?? '');
  const [pickupLat, setPickupLat] = useState<number | null>(currentOrganisation?.latitude ?? null);
  const [pickupLon, setPickupLon] = useState<number | null>(currentOrganisation?.longitude ?? null);
  const [pickupAutoDetected, setPickupAutoDetected] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentOrganisation) return;
    setPickupLocation((prev) => (prev.trim() ? prev : currentOrganisation.address));
    setPickupLat((prev) => prev ?? currentOrganisation.latitude ?? null);
    setPickupLon((prev) => prev ?? currentOrganisation.longitude ?? null);
  }, [currentOrganisation]);

  if (!currentUser || !currentOrganisation) return null;

  const pastMealWindowToday = isMealSlotPassedForDate(mealCategory, availabilityDate);
  const mealWindowInfo = getMealWindowSpec(mealCategory);

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE' &&
    currentOrganisation.offersFood;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const fd = new FormData(e.currentTarget);
    const foodName = String(fd.get('foodName') ?? '').trim();
    const description = String(fd.get('description') ?? '').trim();
    const foodType = String(fd.get('foodType') ?? 'SURPLUS') as FoodType;
    const mealCategory = String(fd.get('mealCategory') ?? 'LUNCH') as MealCategory;
    const preparationDatetime = String(fd.get('preparationDatetime') ?? '').trim();
    const lastConsumptionDatetime = String(fd.get('lastConsumptionDatetime') ?? '').trim();
    const availabilityDate = String(fd.get('availabilityDate') ?? '').trim();
    const location = pickupLocation.trim();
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
    if (!servingArrangement) {
      setError('Please select how the food will be served to beneficiaries.');
      return;
    }
    if (
      typeof estimatedServings !== 'number' ||
      !Number.isFinite(estimatedServings) ||
      estimatedServings < 1 ||
      estimatedServings > 100000
    ) {
      setError('Please enter servings / meal portions between 1 and 100,000.');
      return;
    }
    if (servingArrangement === 'OTHER' && !servingArrangementOther.trim()) {
      setError('Please describe the serving arrangement when Other is selected.');
      return;
    }
    if (isMealSlotPassedForDate(mealCategory, availabilityDate) && !staleMealFreshConfirmed) {
      setError(
        `It is past ${mealWindowInfo.label} hours (${mealWindowInfo.windowLabel}) today. Please tick the confirmation that this food is still fresh, otherwise do not add this listing.`,
      );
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
    if (
      allowCrossDistrict &&
      (typeof maxTransportDistanceKm !== 'number' ||
        !Number.isFinite(maxTransportDistanceKm) ||
        maxTransportDistanceKm < 1 ||
        maxTransportDistanceKm > 1000)
    ) {
      setError('Please enter a valid transport distance between 1 and 1000 km.');
      return;
    }
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createFoodOffer({
        foodName,
        description,
        servingArrangement,
        servingArrangementOther:
          servingArrangement === 'OTHER' ? servingArrangementOther.trim() : undefined,
        foodType,
        mealCategory,
        estimatedServings,
        preparationDatetime,
        lastConsumptionDatetime,
        location,
        district: currentOrganisation.city,
        latitude: pickupLat,
        longitude: pickupLon,
        allowCrossDistrict,
        maxTransportDistanceKm:
          allowCrossDistrict && typeof maxTransportDistanceKm === 'number'
            ? maxTransportDistanceKm
            : null,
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

          <ServingArrangementSelector
            value={servingArrangement}
            otherValue={servingArrangementOther}
            onChange={setServingArrangement}
            onOtherChange={setServingArrangementOther}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Meal Category *</label>
              <select
                name="mealCategory"
                value={mealCategory}
                onChange={(e) => {
                  setMealCategory(e.target.value as MealCategory);
                  setStaleMealFreshConfirmed(false);
                }}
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
              <label className="block text-xs font-medium text-[#46524E]">
                Servings / Meal Portions *
              </label>
              <input
                name="estimatedServings"
                type="number"
                min={1}
                max={100000}
                required
                placeholder="1–100000"
                value={estimatedServings}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setEstimatedServings(parseNumericInput(e.target.value, { max: 100000 }))
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Quantity Unit</label>
              <div className="mt-1 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-2 text-sm font-medium text-[#46524E]">
                SERVINGS (Meal Portions)
              </div>
            </div>
          </div>

          {pastMealWindowToday && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
              <p className="font-semibold text-amber-900">
                Earlier-Meal Freshness Confirmation Required *
              </p>
              <p>
                <strong>{mealWindowInfo.label}</strong> hours ({mealWindowInfo.windowLabel}) have
                already passed for {availabilityDate}. Only add this food if it was properly
                preserved and is <strong>still fresh</strong> — otherwise do not add it.
              </p>
              <label className="inline-flex cursor-pointer items-start gap-2 font-semibold text-[#182329]">
                <input
                  type="checkbox"
                  checked={staleMealFreshConfirmed}
                  onChange={(e) => setStaleMealFreshConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-amber-500 accent-[#126B43]"
                />
                <span>
                  I confirm this {mealWindowInfo.label.toLowerCase()} food is still fresh, properly
                  stored, and safe to serve right now.
                </span>
              </label>
            </div>
          )}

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
                min={initialDates.availabilityDate}
                value={availabilityDate}
                onChange={(e) => {
                  setAvailabilityDate(e.target.value);
                  setStaleMealFreshConfirmed(false);
                }}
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
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="Hall, hotel, or street address for pickup"
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
              <AddressCheckBanner visible={pickupAutoDetected} />
            </div>
          </div>

          <LocationPickerMap
            district={currentOrganisation.city}
            districtLocked
            latitude={pickupLat}
            longitude={pickupLon}
            onChange={(nextLat, nextLon) => {
              setPickupLat(nextLat);
              setPickupLon(nextLon);
              if (nextLat == null || nextLon == null) {
                setPickupAutoDetected(false);
              }
            }}
            currentAddress={pickupLocation}
            onAddressDetected={(addr) => {
              setPickupLocation(addr);
              setPickupAutoDetected(true);
            }}
            orgSavedCoords={{
              latitude: currentOrganisation.latitude,
              longitude: currentOrganisation.longitude,
            }}
            title="Pin Food Pickup Location on Map (Optional)"
            subtitle='Defaults to your organisation pin. Click "Use Current Location" or drag the pin if picking up from an event hall or another venue.'
            pinLabel="Food Pickup Pin"
            heightClass="h-56"
          />

          <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 space-y-3 text-xs">
            <div>
              <p className="font-semibold text-[#182329]">
                District Reach &amp; Food Transport Limit *
              </p>
              <p className="mt-0.5 text-[#64716D]">
                By default, food listings are shown only to verified trusts in{' '}
                <strong>{currentOrganisation.city}</strong> to avoid long-distance spoilage.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${
                  !allowCrossDistrict
                    ? 'border-[#126B43] bg-[#F2FAF5] ring-1 ring-[#126B43]/20'
                    : 'border-[#D8DFDA] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="crossDistrictReach"
                  checked={!allowCrossDistrict}
                  onChange={() => setAllowCrossDistrict(false)}
                  className="mt-0.5 h-4 w-4 accent-[#126B43]"
                />
                <span>
                  <span className="block font-semibold text-[#182329]">
                    Same District Only ({currentOrganisation.city})
                  </span>
                  <span className="block text-[#64716D]">
                    Only trusts inside {currentOrganisation.city} will see this food listing.
                  </span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${
                  allowCrossDistrict
                    ? 'border-[#126B43] bg-[#F2FAF5] ring-1 ring-[#126B43]/20'
                    : 'border-[#D8DFDA] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="crossDistrictReach"
                  checked={allowCrossDistrict}
                  onChange={() => setAllowCrossDistrict(true)}
                  className="mt-0.5 h-4 w-4 accent-[#126B43]"
                />
                <span>
                  <span className="block font-semibold text-[#182329]">
                    Yes — OK to Transport to Nearby Districts
                  </span>
                  <span className="block text-[#64716D]">
                    Specify how many km you are willing to deliver/coordinate across districts.
                  </span>
                </span>
              </label>
            </div>

            {allowCrossDistrict && (
              <div className="rounded-lg border border-[#C6E6CC] bg-white p-3.5 space-y-1.5">
                <label className="block text-xs font-semibold text-[#182329]">
                  How many km are you OK to transport food to another district? *
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    placeholder="1–1000"
                    value={maxTransportDistanceKm}
                    onKeyDown={blockInvalidIntegerKeys}
                    onChange={(e) =>
                      setMaxTransportDistanceKm(parseNumericInput(e.target.value, { max: 1000 }))
                    }
                    className="w-36 rounded-lg border border-[#D8DFDA] px-3 py-1.5 text-sm font-semibold text-[#182329]"
                  />
                  <span className="text-[11px] text-[#64716D]">
                    km · Max <strong>1,000 km</strong> (NGOs outside {currentOrganisation.city} will see this food in Available Food{' '}
                    {typeof maxTransportDistanceKm === 'number' && maxTransportDistanceKm > 0 ? (
                      <>
                        only if within <strong>{maxTransportDistanceKm} km</strong>
                      </>
                    ) : (
                      'once you enter a distance between 1 and 1,000 km'
                    )}
                    )
                  </span>
                </div>
              </div>
            )}
          </div>

          <ProviderDistrictProximityCard
            providerName={currentOrganisation.name}
            providerDistrict={currentOrganisation.city}
            pickupLocation={pickupLocation || currentOrganisation.address}
            providerLatitude={pickupLat}
            providerLongitude={pickupLon}
            allowCrossDistrict={allowCrossDistrict}
            maxTransportDistanceKm={
              allowCrossDistrict && typeof maxTransportDistanceKm === 'number'
                ? maxTransportDistanceKm
                : null
            }
            ngos={state.organisations.filter(
              (o) =>
                o.organisationType === 'NGO' &&
                o.verificationStatus === 'APPROVED' &&
                o.organisationStatus === 'ACTIVE',
            )}
          />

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
              disabled={pastMealWindowToday && !staleMealFreshConfirmed}
              title={
                pastMealWindowToday && !staleMealFreshConfirmed
                  ? 'Confirm that earlier-meal food is still fresh above to publish'
                  : undefined
              }
              className="rounded-lg bg-[#126B43] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0E5837] disabled:cursor-not-allowed disabled:opacity-50"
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
  const providerOrg = state.organisations.find((o) => o.id === offer.providerOrganisationId);
  const providerDistrict = offer.district ?? providerOrg?.city ?? 'Unspecified';
  const approvedNgos = state.organisations.filter(
    (o) =>
      o.organisationType === 'NGO' &&
      o.verificationStatus === 'APPROVED' &&
      o.organisationStatus === 'ACTIVE',
  );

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
            <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-[#64716D]">Serving Arrangement: </span>
              <span className="font-semibold text-navy-900">
                {formatServingArrangement(offer.servingArrangement, offer.servingArrangementOther)}
              </span>
            </div>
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
                  <MapPin className="h-3 w-3" /> District &amp; Location
                </span>
                <p className="font-medium">
                  {providerDistrict} • {offer.location}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ProviderDistrictProximityCard
        providerName={providerOrg?.name ?? 'Provider'}
        providerDistrict={providerDistrict}
        pickupLocation={offer.location}
        providerLatitude={offer.latitude ?? providerOrg?.latitude ?? null}
        providerLongitude={offer.longitude ?? providerOrg?.longitude ?? null}
        allowCrossDistrict={Boolean(offer.allowCrossDistrict)}
        maxTransportDistanceKm={offer.maxTransportDistanceKm ?? null}
        ngos={approvedNgos}
      />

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
                  className="flex flex-col gap-3 rounded-lg border border-[#E5E9E6] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-2 flex-1">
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
                    <FoodDistanceInfoCard
                      compact
                      providerName={providerOrg?.name ?? 'Provider'}
                      providerDistrict={providerDistrict}
                      providerLocation={offer.location}
                      providerLatitude={offer.latitude ?? providerOrg?.latitude ?? null}
                      providerLongitude={offer.longitude ?? providerOrg?.longitude ?? null}
                      ngoName={ngo?.name}
                      ngoDistrict={ngo?.city}
                      ngoLatitude={ngo?.latitude ?? null}
                      ngoLongitude={ngo?.longitude ?? null}
                      allowCrossDistrict={Boolean(offer.allowCrossDistrict)}
                      maxTransportDistanceKm={offer.maxTransportDistanceKm ?? null}
                    />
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
