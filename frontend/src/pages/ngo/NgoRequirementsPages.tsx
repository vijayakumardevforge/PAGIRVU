import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, XCircle } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { AddressMapHelperButton } from '../../components/maps/AddressMapHelperModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { FoodUnit, GoodsCategory, GoodsUnit, MealCategory } from '../../types';
import {
  blockInvalidIntegerKeys,
  FOOD_UNITS,
  formatDate,
  formatGoodsCategoryLabel,
  formatMealCategoryLabel,
  formatQuantityUnit,
  getGoodsCategories,
  GOODS_UNITS,
  NumericInputValue,
  parseNumericInput,
  toDateInputValue,
} from '../../utils/format';
import {
  getDefaultAvailableMealForDate,
  getMealWindows,
  isMealSlotPassedForDate,
  isSameLocalDate,
} from '../../utils/mealTiming';
import { getIstDateStr, getServerNow } from '../../utils/serverTime';

export const NgoFoodRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [openCreate, setOpenCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [requiredDate, setRequiredDate] = useState(() =>
    getIstDateStr(new Date(getServerNow().getTime() + 3 * 86400000)),
  );
  const [mealCategory, setMealCategory] = useState<MealCategory>('LUNCH');
  const [showSameDayTimings, setShowSameDayTimings] = useState(true);
  const [reqFormError, setReqFormError] = useState('');
  const [requiredQuantity, setRequiredQuantity] = useState<NumericInputValue>(50);
  const [quantityUnit, setQuantityUnit] = useState<FoodUnit>('SERVINGS');
  const [estimatedPeople, setEstimatedPeople] = useState<NumericInputValue>(50);
  const [location, setLocation] = useState(currentOrganisation?.address ?? '');
  const [notes, setNotes] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const todayDateStr = getIstDateStr();
  const requestingForToday = isSameLocalDate(requiredDate);

  const handleRequiredDateChange = (nextDate: string) => {
    setRequiredDate(nextDate);
    setReqFormError('');
    if (isMealSlotPassedForDate(mealCategory, nextDate)) {
      setMealCategory(getDefaultAvailableMealForDate(nextDate));
    }
  };

  const myReqs = state.foodRequirements.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqFormError('');
    if (typeof requiredQuantity !== 'number' || requiredQuantity < 1) {
      setReqFormError(
        tr(
          'Please enter a valid required quantity (at least 1).',
          'சரியான தேவையான அளவை (குறைந்தது 1) உள்ளிடவும்.',
        ),
      );
      return;
    }
    if (typeof estimatedPeople !== 'number' || estimatedPeople < 1) {
      setReqFormError(
        tr(
          'Please enter a valid estimated people count (at least 1).',
          'சரியான மக்கள் எண்ணிக்கையை (குறைந்தது 1) உள்ளிடவும்.',
        ),
      );
      return;
    }
    if (isMealSlotPassedForDate(mealCategory, requiredDate)) {
      setReqFormError(
        tr(
          'That meal window has already passed for today. Please select an upcoming meal or pick tomorrow.',
          'இன்றைய அந்த உணவு நேரம் ஏற்கனவே கடந்துவிட்டது. வரவிருக்கும் உணவைத் தேர்ந்தெடுக்கவும் அல்லது நாளை தேதியைத் தேர்ந்தெடுக்கவும்.',
        ),
      );
      return;
    }
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createFoodOrGoodsRequirement({
        donationType: 'FOOD',
        title: title.trim(),
        mealCategory,
        requiredDate,
        requiredQuantity,
        estimatedPeople,
        quantityUnit,
        location: location.trim(),
        notes: notes.trim(),
      }),
    );
    if (ok) {
      setOpenCreate(false);
      setTitle('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('My Food Requirements', 'எனது உணவு தேவைகள்')}
        description={tr(
          'Publish meal needs so approved providers can respond using compatible food listings.',
          'அங்கீகரிக்கப்பட்ட Providers பொருத்தமான உணவுப் பட்டியல்கள் மூலம் பதிலளிக்க உணவு தேவைகளை வெளியிடவும்.',
        )}
        actions={
          canDonate ? (
            <button
              type="button"
              onClick={() => {
                setReqFormError('');
                setRequiredQuantity(50);
                setEstimatedPeople(50);
                setOpenCreate(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              <Plus className="h-4 w-4" /> {tr('Publish Food Requirement', 'உணவு தேவையை வெளியிடு')}
            </button>
          ) : undefined
        }
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        {myReqs.map((req) => {
          const responses = state.foodDonationRequests.filter(
            (r) => r.foodRequirementId === req.id,
          );
          const unitLabel = formatQuantityUnit(req.quantityUnit, language);
          return (
            <div
              key={req.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-navy-900">{req.title}</h3>
                  <p className="text-xs text-[#64716D]">
                    {tr('Needed:', 'தேவை:')} <strong>{req.requiredQuantity} {unitLabel}</strong> •{' '}
                    {formatMealCategoryLabel(req.mealCategory, language)} •{' '}
                    {tr('Required Date:', 'தேவைப்படும் தேதி:')} {formatDate(req.requiredDate)} •{' '}
                    {req.location}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={req.status} />
                  {req.status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={() =>
                        void runAsyncAction(() => pagirvuApiService.closeRequirement(req.id))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] px-2.5 py-1 text-xs font-medium text-[#46524E] hover:bg-[#F7F8F6]"
                    >
                      <XCircle className="h-3.5 w-3.5" /> {tr('Close', 'மூடு')}
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#64716D]">{req.notes}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs font-medium text-forest-800">
                  {tr('Linked Provider Responses / Requests:', 'இணைக்கப்பட்ட Provider பதில்கள் / கோரிக்கைகள்:')}{' '}
                  {responses.length}
                </p>
                {responses.some(
                  (r) => r.initiatedBy === 'PROVIDER' && r.status === 'PENDING',
                ) && (
                  <Link
                    to="/ngo/incoming-donations"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#DFF2E3] px-2.5 py-1 text-xs font-semibold text-[#176B3C] hover:bg-[#CCEAD3]"
                  >
                    {tr('Review in Incoming Offers', 'வரும் வழங்கல்களில் பார்')}{' '}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={openCreate}
        onClose={() => {
          setOpenCreate(false);
          setReqFormError('');
        }}
        title={tr('Publish Food Requirement', 'உணவு தேவையை வெளியிடு')}
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {reqFormError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {reqFormError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Requirement Title / Food Need *', 'தேவை தலைப்பு / உணவு தேவை *')}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder={tr(
                  "e.g., Community Children's Lunch",
                  'எ.கா., சமூக குழந்தைகள் மதிய உணவு',
                )}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Required Date *', 'தேவைப்படும் தேதி *')}
              </label>
              <input
                type="date"
                required
                min={todayDateStr}
                value={requiredDate}
                onChange={(e) => handleRequiredDateChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Meal Category *', 'உணவு வேளை வகை *')}
              </label>
              {requestingForToday && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#5B6763]">
                  <input
                    type="checkbox"
                    checked={showSameDayTimings}
                    onChange={(e) => setShowSameDayTimings(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#126B43]"
                  />
                  {tr("Show today's meal timings", 'இன்றைய உணவு நேரங்களைக் காட்டு')}
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {getMealWindows(language).map((m) => {
                const passed =
                  requestingForToday && isMealSlotPassedForDate(m.value, requiredDate);
                const selected = mealCategory === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    disabled={passed}
                    onClick={() => {
                      setMealCategory(m.value);
                      setReqFormError('');
                    }}
                    className={`rounded-lg border px-3 py-2 text-left transition ${
                      passed
                        ? 'cursor-not-allowed border-[#E5E9E6] bg-[#F7F8F6] opacity-45 blur-[0.6px] select-none'
                        : selected
                          ? 'border-[#126B43] bg-[#F2FAF5] ring-1 ring-[#126B43]/25'
                          : 'border-[#D8DFDA] bg-white hover:border-[#9EB8AA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#182329]">{m.label}</span>
                      {passed && (
                        <span className="rounded bg-[#E5E9E6] px-1.5 py-0.5 text-[10px] font-medium text-[#64716D]">
                          {tr('Passed', 'முடிந்தது')}
                        </span>
                      )}
                    </div>
                    {requestingForToday && showSameDayTimings && (
                      <div className="mt-0.5 text-[11px] text-[#5B6763]">{m.windowLabel}</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Quantity *', 'அளவு *')}
              </label>
              <input
                type="number"
                min={1}
                max={100000}
                required
                placeholder="1–100000"
                value={requiredQuantity}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setRequiredQuantity(parseNumericInput(e.target.value, { max: 100000 }))
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Unit *', 'அலகு (Unit) *')}
              </label>
              <select
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value as FoodUnit)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {FOOD_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {formatQuantityUnit(u, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Est. People *', 'மதிப்பீட்டு மக்கள் *')}
              </label>
              <input
                type="number"
                min={1}
                max={100000}
                required
                placeholder="1–100000"
                value={estimatedPeople}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setEstimatedPeople(parseNumericInput(e.target.value, { max: 100000 }))
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Delivery Location *', 'விநியோக முகவரி *')}
              </label>
              <AddressMapHelperButton
                district={currentOrganisation.city}
                currentAddress={location}
                onApplyAddress={setLocation}
                defaultCoords={{
                  latitude: currentOrganisation.latitude,
                  longitude: currentOrganisation.longitude,
                }}
                modalTitle={tr('Pick Food Delivery Location on Map', 'வரைபடத்தில் உணவு வழங்கும் இடத்தைத் தேர்வு செய்')}
              />
            </div>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46524E]">{tr('Notes', 'குறிப்புகள்')}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpenCreate(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
            >
              {tr('Publish Requirement', 'தேவையை வெளியிடு')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const NgoGoodsRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const [openCreate, setOpenCreate] = useState(false);

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<GoodsCategory>('BLANKETS');
  const [requiredQuantity, setRequiredQuantity] = useState<NumericInputValue>(50);
  const [quantityUnit, setQuantityUnit] = useState<GoodsUnit>('PIECES');
  const [requiredByDate, setRequiredByDate] = useState(() =>
    toDateInputValue(new Date(Date.now() + 7 * 86400000)),
  );
  const [location, setLocation] = useState(currentOrganisation?.address ?? '');
  const [description, setDescription] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const myReqs = state.goodsRequirements.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof requiredQuantity !== 'number' || requiredQuantity < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createFoodOrGoodsRequirement({
        donationType: 'GOODS',
        title: itemName.trim(),
        goodsCategory: category,
        description: description.trim(),
        requiredQuantity,
        quantityUnit,
        requiredDate: requiredByDate,
        location: location.trim(),
      }),
    );
    if (ok) {
      setOpenCreate(false);
      setItemName('');
      setDescription('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('My Goods Requirements', 'எனது பொருட்கள் தேவைகள்')}
        description={tr(
          'Publish non-food essential requirements for approved providers to fulfil.',
          'அங்கீகரிக்கப்பட்ட Providers நிறைவேற்ற உணவு அல்லாத அத்தியாவசியத் தேவைகளை வெளியிடவும்.',
        )}
        actions={
          canDonate ? (
            <button
              type="button"
              onClick={() => {
                setRequiredQuantity(50);
                setOpenCreate(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              <Plus className="h-4 w-4" /> {tr('Publish Goods Requirement', 'பொருட்கள் தேவையை வெளியிடு')}
            </button>
          ) : undefined
        }
      />
      <OrgStatusGateBanner />

      <div className="space-y-4">
        {myReqs.map((req) => {
          const responses = state.goodsDonationRequests.filter(
            (r) => r.goodsRequirementId === req.id,
          );
          const unitLabel = formatQuantityUnit(req.quantityUnit, language);
          return (
          <div
            key={req.id}
            className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-2"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-navy-900">{req.itemName}</h3>
                <p className="text-xs text-[#64716D]">
                  {formatGoodsCategoryLabel(req.category, language)} • {tr('Needed:', 'தேவை:')}{' '}
                  <strong>{req.requiredQuantity} {unitLabel}</strong> •{' '}
                  {tr('By:', 'தேவைப்படும் தேதி:')} {formatDate(req.requiredByDate)} • {req.location}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={req.status} />
                {req.status === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() =>
                      void runAsyncAction(() => pagirvuApiService.closeRequirement(req.id))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] px-2.5 py-1 text-xs font-medium text-[#46524E]"
                  >
                    <XCircle className="h-3.5 w-3.5" /> {tr('Close', 'மூடு')}
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-[#64716D]">{req.description}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs font-medium text-forest-800">
                {tr('Linked Provider Responses / Requests:', 'இணைக்கப்பட்ட Provider பதில்கள் / கோரிக்கைகள்:')}{' '}
                {responses.length}
              </p>
              {responses.some(
                (r) => r.initiatedBy === 'PROVIDER' && r.status === 'PENDING',
              ) && (
                <Link
                  to="/ngo/incoming-donations"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#DFF2E3] px-2.5 py-1 text-xs font-semibold text-[#176B3C] hover:bg-[#CCEAD3]"
                >
                  {tr('Review in Incoming Offers', 'வரும் வழங்கல்களில் பார்')}{' '}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
          );
        })}
      </div>

      <Modal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title={tr('Publish Goods Requirement', 'பொருட்கள் தேவையை வெளியிடு')}
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Item Name *', 'பொருளின் பெயர் *')}
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Category *', 'பிரிவு *')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GoodsCategory)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {getGoodsCategories(language).map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Quantity *', 'அளவு *')}
              </label>
              <input
                type="number"
                min={1}
                max={100000}
                required
                placeholder="1–100000"
                value={requiredQuantity}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setRequiredQuantity(parseNumericInput(e.target.value, { max: 100000 }))
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Unit *', 'அலகு (Unit) *')}
              </label>
              <select
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value as GoodsUnit)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {GOODS_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {formatQuantityUnit(u, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Required By *', 'தேவைப்படும் தேதி *')}
              </label>
              <input
                type="date"
                required
                value={requiredByDate}
                onChange={(e) => setRequiredByDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Location *', 'இடம் *')}
              </label>
              <AddressMapHelperButton
                district={currentOrganisation.city}
                currentAddress={location}
                onApplyAddress={setLocation}
                defaultCoords={{
                  latitude: currentOrganisation.latitude,
                  longitude: currentOrganisation.longitude,
                }}
                modalTitle={tr('Pick Delivery Location on Map', 'வரைபடத்தில் விநியோக இடத்தைத் தேர்வு செய்')}
              />
            </div>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Description *', 'விளக்கம் *')}
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpenCreate(false)}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
            >
              {tr('Cancel', 'ரத்து')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
            >
              {tr('Publish Requirement', 'தேவையை வெளியிடு')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
