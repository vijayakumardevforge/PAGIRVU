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
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { FoodDonation, FoodType, MealCategory, ServingArrangement } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatDateTime,
  formatMealCategoryLabel,
  formatQuantityUnit,
  formatServingArrangement,
  getEffectiveFoodStatus,
  getFoodAllocatedQuantity,
  getFoodRemainingQuantity,
  getMealCategories,
  getServingArrangementOptions,
  NumericInputValue,
  parseNumericInput,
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
}) => {
  const { tr, language } = useLanguage();
  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-medium text-[#46524E]">
        {tr('How will the food be served to beneficiaries? *', 'பயனாளிகளுக்கு உணவு எவ்வாறு பரிமாறப்படும்? *')}
      </label>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {getServingArrangementOptions(language).map((opt) => {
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
            {tr('Describe Serving Arrangement *', 'பரிமாறும் முறையை விவரிக்கவும் *')}
          </label>
          <textarea
            name="servingArrangementOther"
            rows={2}
            required
            value={otherValue}
            onChange={(e) => onOtherChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            placeholder={tr(
              'Describe how the food will be served or handed over...',
              'உணவு எவ்வாறு பரிமாறப்படும் அல்லது ஒப்படைக்கப்படும் என்பதை விவரிக்கவும்...',
            )}
          />
        </div>
      )}
    </div>
  );
};

export const ProviderFoodDonationsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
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
      setEditError(
        tr(
          'Please fill in all required listing and date/time fields.',
          'தேவையான அனைத்து பட்டியல் மற்றும் தேதி/நேர விவரங்களையும் நிரப்பவும்.',
        ),
      );
      return;
    }
    if (editServingArrangement === 'OTHER' && !editServingArrangementOther.trim()) {
      setEditError(
        tr(
          'Please describe the serving arrangement when Other is selected.',
          'மற்றவை (Other) தேர்ந்தெடுத்தால் பரிமாறும் முறையை விவரிக்கவும்.',
        ),
      );
      return;
    }
    if (
      editAllowCrossDistrict &&
      (typeof editMaxKm !== 'number' || !Number.isFinite(editMaxKm) || editMaxKm < 1 || editMaxKm > 1000)
    ) {
      setEditError(
        tr(
          'Please enter a valid transport distance between 1 and 1000 km.',
          '1 முதல் 1000 km-க்குள் சரியான போக்குவரத்து தூரத்தை உள்ளிடவும்.',
        ),
      );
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
        tr(
          `Total quantity must be between ${Math.max(1, allocated)} and 100,000 ${formatQuantityUnit(editItem.quantityUnit, language)}.`,
          `மொத்த அளவு ${Math.max(1, allocated)} முதல் 100,000 ${formatQuantityUnit(editItem.quantityUnit, language)}-க்குள் இருக்க வேண்டும்.`,
        ),
      );
      return;
    }

    const prepDate = new Date(preparationDatetime);
    const consumeDate = new Date(lastConsumptionDatetime);
    if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
      setEditError(
        tr(
          'Please provide valid preparation and consume-by dates.',
          'சரியான தயாரிப்பு மற்றும் நுகர்வு தேதிகளை உள்ளிடவும்.',
        ),
      );
      return;
    }
    if (consumeDate.getTime() <= prepDate.getTime()) {
      setEditError(
        tr(
          'Last-consumption deadline must be after preparation date/time.',
          'இறுதி நுகர்வு நேரம் தயாரிப்பு நேரத்திற்குப் பிறகு இருக்க வேண்டும்.',
        ),
      );
      return;
    }

    if (!editLocation.trim()) {
      setEditError(
        tr(
          'Please enter the food pickup / dispatch address.',
          'உணவு எடுத்துச் செல்லும் / அனுப்பும் முகவரியை உள்ளிடவும்.',
        ),
      );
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
        title={tr('My Food Donations', 'எனது உணவு நன்கொடைகள்')}
        description={tr(
          'Manage Surplus and Planned food offers, monitor remaining quantities, and review allocations.',
          'Surplus மற்றும் Planned உணவு வழங்கல்களை நிர்வகிக்கவும், மீதமுள்ள அளவையும் ஒதுக்கீடுகளையும் கண்காணிக்கவும்.',
        )}
        actions={
          canDonate && currentOrganisation.offersFood ? (
            <Link
              to="/provider/food-donations/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              <Plus className="h-4 w-4" /> {tr('Add Food Donation', 'உணவு நன்கொடை சேர்')}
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
            {t === 'ALL'
              ? tr('All Food Types', 'அனைத்து உணவு வகைகள்')
              : t === 'SURPLUS'
                ? tr('Surplus Food', 'Surplus உணவு')
                : tr('Planned Food', 'Planned உணவு')}
          </button>
        ))}
      </div>

      {myFood.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title={tr('No food listings found', 'உணவுப் பட்டியல்கள் எதுவும் இல்லை')}
          description={tr(
            'Publish a Surplus or Planned food donation listing to coordinate with verified NGOs.',
            'சரிபார்க்கப்பட்ட NGO-க்களுடன் ஒருங்கிணைக்க Surplus அல்லது Planned உணவுப் பட்டியலை வெளியிடவும்.',
          )}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {myFood.map((offer) => {
            const allocated = getFoodAllocatedQuantity(offer.id, state.foodDonationRequests);
            const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
            const effectiveStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
            const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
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
                      {tr(
                        'Consume-by deadline passed. This listing is EXPIRED and blocked from new requests, acceptance, and handovers.',
                        'நுகர்வு கெடு முடிந்துவிட்டது. இந்தப் பட்டியல் EXPIRED ஆகிவிட்டதால் புதிய கோரிக்கைகள், ஒப்புதல் மற்றும் ஒப்படைப்புகள் தடுக்கப்பட்டுள்ளன.',
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F7F8F6] p-3 text-xs">
                    <span>
                      {tr('Total:', 'மொத்தம்:')} <strong>{offer.totalQuantity}</strong> {unitLabel}
                    </span>
                    <span>
                      {tr('Allocated:', 'ஒதுக்கியது:')} <strong>{allocated}</strong> •{' '}
                      {tr('Left:', 'மீதம்:')} <strong className="text-forest-800">{remaining}</strong>
                    </span>
                    <span className="col-span-2 flex items-center gap-1 text-[#64716D]">
                      <Calendar className="h-3.5 w-3.5" /> {tr('Prepared:', 'தயாரித்தது:')}{' '}
                      {formatDateTime(offer.preparationDatetime)}
                    </span>
                    <span className="col-span-2 flex items-center gap-1 text-rose-700 font-medium">
                      <Clock className="h-3.5 w-3.5" /> {tr('Consume by:', 'நுகர்வு கெடு:')}{' '}
                      {formatDateTime(offer.lastConsumptionDatetime)}
                    </span>
                    <span className="col-span-2 text-[#46524E]">
                      {tr('Serving:', 'பரிமாறும் முறை:')}{' '}
                      <strong className="text-navy-900">
                        {formatServingArrangement(
                          offer.servingArrangement,
                          offer.servingArrangementOther,
                          language,
                        )}
                      </strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      to={`/provider/food-donations/${offer.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <Eye className="h-3.5 w-3.5" /> {tr('View Details', 'விவரம் பார்')}
                    </Link>
                    {effectiveStatus !== 'CLOSED' && effectiveStatus !== 'EXPIRED' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(offer)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> {tr('Edit', 'திருத்து')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCloseTarget(offer)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> {tr('Close Listing', 'பட்டியலை மூடு')}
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
        title={tr('Edit Food Donation Listing', 'உணவு நன்கொடைப் பட்டியலைத் திருத்து')}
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
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Food Name *', 'உணவுப் பெயர் *')}
                </label>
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
                  {tr('Total Quantity', 'மொத்த அளவு')} ({formatQuantityUnit(editItem.quantityUnit, language)}) *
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
                  {tr('Preparation Date & Time *', 'தயாரிப்பு தேதி & நேரம் *')}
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
                  {tr('Last-Consumption Deadline *', 'இறுதி நுகர்வு கெடு *')}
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
                  {tr('Direct Delivery Time *', 'நேரடி விநியோக நேரம் *')}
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
                  {tr('Availability Date *', 'கிடைக்கும் தேதி *')}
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
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Description *', 'விளக்கம் *')}
              </label>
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
                {tr('Pickup / Dispatch Address *', 'எடுத்துச் செல்லும் / அனுப்பும் முகவரி *')}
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
              title={tr('Food Pickup Map Pin (Optional)', 'உணவு எடுக்கும் இடத்தின் வரைபடப் புள்ளி (விருப்பத் தேர்வு)')}
              subtitle={tr(
                'Update pickup pin with "Use Current Location" or drag the marker.',
                '"தற்போதைய இடத்தைப் பயன்படுத்து" அல்லது குறியீட்டை இழுத்து இடத்தைப் புதுப்பிக்கவும்.',
              )}
              pinLabel={tr('Food Pickup Pin', 'உணவு எடுக்கும் புள்ளி')}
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
                    {tr('Also share with NGOs in nearby districts', 'அருகிலுள்ள மாவட்ட NGO-க்களுடனும் பகிர்')}
                  </strong>
                  <span className="block text-[#64716D]">
                    {tr(
                      `Unchecked = visible to ${editItem.district ?? currentOrganisation.city} NGOs only.`,
                      `தேர்வு செய்யாவிடில் = ${editItem.district ?? currentOrganisation.city} NGO-க்களுக்கு மட்டுமே தெரியும்.`,
                    )}
                  </span>
                </span>
              </label>
              {editAllowCrossDistrict && (
                <div>
                  <label className="block font-medium text-[#182329]">
                    {tr(
                      'Maximum transport distance you are OK with (km) *',
                      'நீங்கள் கொண்டு செல்ல ஒப்புக்கொள்ளும் அதிகபட்ச தூரம் (km) *',
                    )}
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
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
              >
                {tr('Save Changes', 'மாற்றங்களைச் சேமி')}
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
        title={tr('Close Food Listing?', 'உணவுப் பட்டியலை மூடவா?')}
        message={tr(
          `Close "${closeTarget?.foodName}"? Existing accepted allocations remain valid, but no new NGO requests can be made.`,
          `"${closeTarget?.foodName}" பட்டியலை மூடவா? ஏற்கனவே ஏற்றுக்கொண்ட ஒதுக்கீடுகள் செல்லுபடியாகும்; ஆனால் புதிய NGO கோரிக்கைகள் அனுப்ப முடியாது.`,
        )}
        confirmLabel={tr('Close Listing', 'பட்டியலை மூடு')}
        tone="danger"
      />
    </div>
  );
};

export const ProviderAddFoodPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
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
  const mealWindowInfo = getMealWindowSpec(mealCategory, language);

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
      setError(
        tr(
          'Please complete all required fields and date/time values.',
          'தேவையான அனைத்து விவரங்களையும் தேதி/நேர மதிப்புகளையும் நிரப்பவும்.',
        ),
      );
      return;
    }
    if (!servingArrangement) {
      setError(
        tr(
          'Please select how the food will be served to beneficiaries.',
          'பயனாளிகளுக்கு உணவு எவ்வாறு பரிமாறப்படும் என்பதைத் தேர்ந்தெடுக்கவும்.',
        ),
      );
      return;
    }
    if (
      typeof estimatedServings !== 'number' ||
      !Number.isFinite(estimatedServings) ||
      estimatedServings < 1 ||
      estimatedServings > 100000
    ) {
      setError(
        tr(
          'Please enter servings / meal portions between 1 and 100,000.',
          '1 முதல் 100,000-க்குள் உணவு அளவு / பங்குகளை உள்ளிடவும்.',
        ),
      );
      return;
    }
    if (servingArrangement === 'OTHER' && !servingArrangementOther.trim()) {
      setError(
        tr(
          'Please describe the serving arrangement when Other is selected.',
          'மற்றவை (Other) தேர்ந்தெடுத்தால் பரிமாறும் முறையை விவரிக்கவும்.',
        ),
      );
      return;
    }
    if (isMealSlotPassedForDate(mealCategory, availabilityDate) && !staleMealFreshConfirmed) {
      setError(
        tr(
          `It is past ${mealWindowInfo.label} hours (${mealWindowInfo.windowLabel}) today. Please tick the confirmation that this food is still fresh, otherwise do not add this listing.`,
          `இன்று ${mealWindowInfo.label} நேரம் (${mealWindowInfo.windowLabel}) கடந்துவிட்டது. உணவு இன்னும் புதியதாகவும் பாதுகாப்பாகவும் உள்ளதா என்பதை உறுதிசெய்து டிக் செய்யவும்; இல்லையெனில் சேர்க்க வேண்டாம்.`,
        ),
      );
      return;
    }
    const prepDate = new Date(preparationDatetime);
    const consumeDate = new Date(lastConsumptionDatetime);
    if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
      setError(
        tr(
          'Please enter valid preparation and last-consumption dates.',
          'சரியான தயாரிப்பு மற்றும் இறுதி நுகர்வு தேதிகளை உள்ளிடவும்.',
        ),
      );
      return;
    }
    if (consumeDate.getTime() <= prepDate.getTime()) {
      setError(
        tr(
          'Last-consumption deadline must be after preparation date/time.',
          'இறுதி நுகர்வு நேரம் தயாரிப்பு நேரத்திற்குப் பிறகு இருக்க வேண்டும்.',
        ),
      );
      return;
    }
    if (consumeDate.getTime() <= Date.now()) {
      setError(
        tr(
          'Last-consumption deadline must be in the future; expired food cannot be listed.',
          'இறுதி நுகர்வு நேரம் எதிர்காலத்தில் இருக்க வேண்டும்; காலாவதியான உணவைப் பதிவிட முடியாது.',
        ),
      );
      return;
    }
    if (
      allowCrossDistrict &&
      (typeof maxTransportDistanceKm !== 'number' ||
        !Number.isFinite(maxTransportDistanceKm) ||
        maxTransportDistanceKm < 1 ||
        maxTransportDistanceKm > 1000)
    ) {
      setError(
        tr(
          'Please enter a valid transport distance between 1 and 1000 km.',
          '1 முதல் 1000 km-க்குள் சரியான போக்குவரத்து தூரத்தை உள்ளிடவும்.',
        ),
      );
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
        title={tr('Add Food Donation Listing', 'உணவு நன்கொடைப் பட்டியலைச் சேர்')}
        description={tr(
          'Publish prepared Surplus Food or Planned Food suitable for human consumption.',
          'மனித நுகர்வுக்கு ஏற்ற தயாரிக்கப்பட்ட Surplus உணவு அல்லது Planned உணவை வெளியிடவும்.',
        )}
      />
      <OrgStatusGateBanner />

      {!canDonate ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          {tr(
            'Food listing creation requires an APPROVED and ACTIVE provider organisation with Offers Food enabled.',
            'உணவுப் பட்டியல் உருவாக்க APPROVED மற்றும் ACTIVE Status உடன் உணவு வழங்கல் இயக்கப்பட்ட Provider நிறுவனம் தேவை.',
          )}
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
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Food Name / Title *', 'உணவின் பெயர் / தலைப்பு *')}
              </label>
              <input
                name="foodName"
                type="text"
                required
                defaultValue=""
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder={tr(
                  'e.g., Steamed Rice, Sambar & Vegetable Curry Meals',
                  'எ.கா., சாதம், சாம்பார் & காய்கறி பொரியல் உணவு',
                )}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Food Type *', 'உணவு வகை *')}
              </label>
              <select
                name="foodType"
                defaultValue="SURPLUS"
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                <option value="SURPLUS">
                  {tr('Surplus Food (Prepared, Unserved)', 'Surplus உணவு (சமைத்த, பரிமாறாதது)')}
                </option>
                <option value="PLANNED">
                  {tr('Planned Food (Prepared for NGO)', 'Planned உணவு (NGO-க்காக தயாரிக்கப்பட்டது)')}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Preparation & Packaging Description *', 'தயாரிப்பு & பேக்கிங் விளக்கம் *')}
            </label>
            <textarea
              name="description"
              rows={3}
              required
              defaultValue=""
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              placeholder={tr(
                'Describe meal contents, allergen/veg info, and hygienic container packing...',
                'உணவு விவரங்கள், சைவம்/அசைவம் மற்றும் சுத்தமான பேக்கிங் முறையை விவரிக்கவும்...',
              )}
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
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Meal Category *', 'உணவு வேளை வகை *')}
              </label>
              <select
                name="mealCategory"
                value={mealCategory}
                onChange={(e) => {
                  setMealCategory(e.target.value as MealCategory);
                  setStaleMealFreshConfirmed(false);
                }}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {getMealCategories(language).map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Servings / Meal Portions *', 'உணவுப் பங்குகள் (Servings) *')}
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
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Quantity Unit', 'அளவு அலகு')}
              </label>
              <div className="mt-1 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-2 text-sm font-medium text-[#46524E]">
                {tr('SERVINGS (Meal Portions)', 'SERVINGS (உணவுப் பங்குகள்)')}
              </div>
            </div>
          </div>

          {pastMealWindowToday && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
              <p className="font-semibold text-amber-900">
                {tr('Earlier-Meal Freshness Confirmation Required *', 'முந்தைய வேளை உணவுப் புதுமை உறுதிப்படுத்தல் *')}
              </p>
              <p>
                {tr(
                  `${mealWindowInfo.label} hours (${mealWindowInfo.windowLabel}) have already passed for ${availabilityDate}. Only add this food if it was properly preserved and is still fresh — otherwise do not add it.`,
                  `${availabilityDate} அன்று ${mealWindowInfo.label} நேரம் (${mealWindowInfo.windowLabel}) ஏற்கனவே முடிந்துவிட்டது. உணவு முறையாகப் பாதுகாக்கப்பட்டு இன்னும் புதியதாக இருந்தால் மட்டுமே சேர்க்கவும் — இல்லையெனில் சேர்க்க வேண்டாம்.`,
                )}
              </p>
              <label className="inline-flex cursor-pointer items-start gap-2 font-semibold text-[#182329]">
                <input
                  type="checkbox"
                  checked={staleMealFreshConfirmed}
                  onChange={(e) => setStaleMealFreshConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-amber-500 accent-[#126B43]"
                />
                <span>
                  {tr(
                    `I confirm this ${mealWindowInfo.label.toLowerCase()} food is still fresh, properly stored, and safe to serve right now.`,
                    `இந்த ${mealWindowInfo.label} இன்னும் புதியதாகவும், முறையாகப் பாதுகாக்கப்பட்டும், இப்போது பரிமாற பாதுகாப்பானதாகவும் உள்ளது என்பதை உறுதிப்படுத்துகிறேன்.`,
                  )}
                </span>
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Preparation Date & Time *', 'தயாரிப்பு தேதி & நேரம் *')}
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
                {tr('Last-Consumption Deadline *', 'இறுதி நுகர்வு கெடு *')}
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
                {tr('Direct Delivery Time *', 'நேரடி விநியோக நேரம் *')}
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
                {tr('Availability Date *', 'கிடைக்கும் தேதி *')}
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
                {tr('Pickup / Dispatch Location *', 'எடுத்துச் செல்லும் / அனுப்பும் முகவரி *')}
              </label>
              <input
                name="location"
                type="text"
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder={tr(
                  'Hall, hotel, or street address for pickup',
                  'மண்டபம், உணவகம் அல்லது தெரு முகவரி',
                )}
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
            title={tr('Pin Food Pickup Location on Map (Optional)', 'வரைபடத்தில் உணவு எடுக்கும் இடத்தைக் குறி (விருப்பத் தேர்வு)')}
            subtitle={tr(
              'Defaults to your organisation pin. Click "Use Current Location" or drag the pin if picking up from an event hall or another venue.',
              'இயல்பாக உங்கள் நிறுவனத்தின் புள்ளி தேர்வாகும். வேறு மண்டபம் என்றால் "தற்போதைய இடத்தைப் பயன்படுத்து" அல்லது புள்ளியை நகர்த்தவும்.',
            )}
            pinLabel={tr('Food Pickup Pin', 'உணவு எடுக்கும் புள்ளி')}
            heightClass="h-56"
          />

          <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 space-y-3 text-xs">
            <div>
              <p className="font-semibold text-[#182329]">
                {tr('District Reach & Food Transport Limit *', 'மாவட்ட வரம்பு & உணவு போக்குவரத்து தூரம் *')}
              </p>
              <p className="mt-0.5 text-[#64716D]">
                {tr(
                  `By default, food listings are shown only to verified trusts in ${currentOrganisation.city} to avoid long-distance spoilage.`,
                  `நீண்ட தூரத்தில் உணவு கெடுவதைத் தவிர்க்க, இயல்பாக ${currentOrganisation.city} மாவட்டத்தில் உள்ள சரிபார்க்கப்பட்ட Trusts-க்கு மட்டுமே இது காட்டப்படும்.`,
                )}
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
                    {tr('Same District Only', 'அதே மாவட்டம் மட்டும்')} ({currentOrganisation.city})
                  </span>
                  <span className="block text-[#64716D]">
                    {tr(
                      `Only trusts inside ${currentOrganisation.city} will see this food listing.`,
                      `${currentOrganisation.city} மாவட்டத்திற்குள் உள்ள Trusts மட்டுமே இந்த உணவுப் பட்டியலைப் பார்க்கும்.`,
                    )}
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
                    {tr('Yes — OK to Transport to Nearby Districts', 'ஆம் — அருகிலுள்ள மாவட்டங்களுக்கும் அனுப்ப சம்மதம்')}
                  </span>
                  <span className="block text-[#64716D]">
                    {tr(
                      'Specify how many km you are willing to deliver/coordinate across districts.',
                      'மாவட்டங்களுக்கு இடையே எத்தனை km வரை வழங்கத் தயாராக உள்ளீர்கள் என்பதைக் குறிப்பிடவும்.',
                    )}
                  </span>
                </span>
              </label>
            </div>

            {allowCrossDistrict && (
              <div className="rounded-lg border border-[#C6E6CC] bg-white p-3.5 space-y-1.5">
                <label className="block text-xs font-semibold text-[#182329]">
                  {tr(
                    'How many km are you OK to transport food to another district? *',
                    'பிற மாவட்டத்திற்கு எத்தனை km வரை உணவைக் கொண்டு செல்ல முடியும்? *',
                  )}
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
                    km · {tr('Max', 'அதிகபட்சம்')} <strong>1,000 km</strong> (
                    {tr(
                      `NGOs outside ${currentOrganisation.city} will see this food in Available Food`,
                      `${currentOrganisation.city}-க்கு வெளியே உள்ள NGO-க்கள் இதைக் காணும்:`,
                    )}{' '}
                    {typeof maxTransportDistanceKm === 'number' && maxTransportDistanceKm > 0
                      ? tr(
                          `only if within ${maxTransportDistanceKm} km`,
                          `${maxTransportDistanceKm} km-க்குள் இருந்தால் மட்டும்`,
                        )
                      : tr(
                          'once you enter a distance between 1 and 1,000 km',
                          '1 முதல் 1,000 km-க்குள் தூரத்தை உள்ளிட்டதும்',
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
                  <strong>{tr('Food Safety Responsibility Notice:', 'உணவுப் பாதுகாப்பு பொறுப்பு அறிவிப்பு:')}</strong>{' '}
                  {tr(
                    'Only prepared, unserved food suitable for human consumption may be listed (uncooked groceries are excluded). Providers retain legal responsibility for safe handling and direct delivery.',
                    'மனித நுகர்வுக்கு ஏற்ற, தயாரிக்கப்பட்ட ஆனால் பரிமாறப்படாத உணவு மட்டுமே பதிவிடப்பட வேண்டும் (சமைக்காத மளிகைப் பொருட்கள் அல்ல). பாதுகாப்பான கையாளுதல் மற்றும் நேரடி விநியோகத்திற்கு Providers சட்டப்பூர்வ பொறுப்பாவர்.',
                  )}
                </p>
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={safetyAccepted}
                    onChange={(e) => setSafetyAccepted(e.target.checked)}
                    className="h-4 w-4 rounded border-amber-400"
                  />
                  {tr(
                    'I confirm this food is unserved, hygienically packed, and suitable for human consumption.',
                    'இந்த உணவு பரிமாறப்படாதது, சுகாதாரமாக பேக் செய்யப்பட்டது மற்றும் மனித நுகர்வுக்கு ஏற்றது என்பதை உறுதிப்படுத்துகிறேன்.',
                  )}
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Link
              to="/provider/food-donations"
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-sm font-medium text-[#46524E]"
            >
              {tr('Cancel', 'ரத்து')}
            </Link>
            <button
              type="submit"
              disabled={pastMealWindowToday && !staleMealFreshConfirmed}
              title={
                pastMealWindowToday && !staleMealFreshConfirmed
                  ? tr(
                      'Confirm that earlier-meal food is still fresh above to publish',
                      'வெளியிட மேலே முந்தைய வேளை உணவு இன்னும் புதியதாக உள்ளதை உறுதிப்படுத்தவும்',
                    )
                  : undefined
              }
              className="rounded-lg bg-[#126B43] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0E5837] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {tr('Publish Food Listing', 'உணவுப் பட்டியலை வெளியிடு')}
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
  const { tr, language } = useLanguage();
  const offer = state.foodDonations.find((f) => f.id === id);

  if (!offer) {
    return (
      <div className="space-y-4">
        <Link
          to="/provider/food-donations"
          className="inline-flex items-center gap-1 text-sm font-medium text-forest-800"
        >
          <ArrowLeft className="h-4 w-4" /> {tr('Back to Food Donations', 'உணவு நன்கொடைகளுக்குத் திரும்பு')}
        </Link>
        <p className="text-sm text-[#64716D]">
          {tr('Food donation listing not found.', 'உணவு நன்கொடைப் பட்டியல் கிடைக்கவில்லை.')}
        </p>
      </div>
    );
  }

  const reqs = state.foodDonationRequests.filter((r) => r.foodDonationId === offer.id);
  const allocated = getFoodAllocatedQuantity(offer.id, state.foodDonationRequests);
  const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
  const effectiveStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
  const providerOrg = state.organisations.find((o) => o.id === offer.providerOrganisationId);
  const providerDistrict = offer.district ?? providerOrg?.city ?? tr('Unspecified', 'குறிப்பிடப்படாதது');
  const approvedNgos = state.organisations.filter(
    (o) =>
      o.organisationType === 'NGO' &&
      o.verificationStatus === 'APPROVED' &&
      o.organisationStatus === 'ACTIVE',
  );
  const unitLabel = formatQuantityUnit(offer.quantityUnit, language);

  return (
    <div className="space-y-6">
      <Link
        to="/provider/food-donations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> {tr('Back to My Food Donations', 'எனது உணவு நன்கொடைகளுக்குத் திரும்பு')}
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
              <span className="font-medium text-[#64716D]">
                {tr('Serving Arrangement:', 'பரிமாறும் முறை:')}{' '}
              </span>
              <span className="font-semibold text-navy-900">
                {formatServingArrangement(
                  offer.servingArrangement,
                  offer.servingArrangementOther,
                  language,
                )}
              </span>
            </div>
            {effectiveStatus === 'EXPIRED' && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {tr(
                  'This food listing has passed its consume-by deadline and is EXPIRED. New NGO requests, acceptances, and handover dispatches are blocked.',
                  'இந்த உணவுப் பட்டியலின் நுகர்வு கெடு முடிந்து EXPIRED ஆகிவிட்டது. புதிய NGO கோரிக்கைகள், ஒப்புதல் மற்றும் ஒப்படைப்பு அனுப்புதல் தடுக்கப்பட்டுள்ளன.',
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-[#64716D]">{tr('Total Quantity', 'மொத்த அளவு')}</span>
                <p className="font-bold text-navy-900">
                  {offer.totalQuantity} {unitLabel}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">{tr('Allocated', 'ஒதுக்கியது')}</span>
                <p className="font-bold text-navy-900">
                  {allocated} {unitLabel}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">{tr('Remaining Available', 'மீதமுள்ள அளவு')}</span>
                <p className="font-bold text-forest-800">
                  {remaining} {unitLabel}
                </p>
              </div>
              <div>
                <span className="text-[#64716D] flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> {tr('Prepared', 'தயாரித்தது')}
                </span>
                <p className="font-medium">{formatDateTime(offer.preparationDatetime)}</p>
              </div>
              <div>
                <span className="text-[#64716D] flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {tr('Consume By', 'நுகர்வு கெடு')}
                </span>
                <p className="font-medium text-rose-700">
                  {formatDateTime(offer.lastConsumptionDatetime)}
                </p>
              </div>
              <div>
                <span className="text-[#64716D] flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {tr('District & Location', 'மாவட்டம் & முகவரி')}
                </span>
                <p className="font-medium">
                  {providerDistrict} • {offer.location}
                </p>
              </div>
            </div>
            <p className="text-xs text-[#64716D]">
              {tr('Meal:', 'வேளை:')} {formatMealCategoryLabel(offer.mealCategory, language)}
            </p>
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
          {tr('NGO Allocations & Requests Linked to This Offer', 'இந்த வழங்கலுடன் இணைக்கப்பட்ட NGO ஒதுக்கீடுகள் & கோரிக்கைகள்')} ({reqs.length})
        </h2>
        {reqs.length === 0 ? (
          <p className="text-sm text-[#64716D]">
            {tr('No requests linked yet.', 'இன்னும் கோரிக்கைகள் எதுவும் இணைக்கப்படவில்லை.')}
          </p>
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
                        {tr('Initiated by', 'தொடங்கியவர்')}{' '}
                        {r.initiatedBy === 'NGO' ? 'Trust / NGO' : 'Provider'} •{' '}
                        {tr('Proposed:', 'கோரியது:')} {r.proposedQuantity} {unitLabel}
                        {r.agreedQuantity
                          ? ` • ${tr('Agreed:', 'ஒப்புக்கொண்டது:')} ${r.agreedQuantity} ${unitLabel}`
                          : ''}
                      </p>
                      <p className="text-[#64716D]">
                        {tr('Handover Batches:', 'ஒப்படைப்பு தொகுப்புகள்:')} {batches.length}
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
