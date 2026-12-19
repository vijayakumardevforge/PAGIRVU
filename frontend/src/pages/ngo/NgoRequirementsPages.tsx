import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, XCircle } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { AddressMapHelperButton } from '../../components/maps/AddressMapHelperModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { FoodUnit, GoodsCategory, GoodsUnit, MealCategory } from '../../types';
import {
  blockInvalidIntegerKeys,
  FOOD_UNITS,
  formatDate,
  GOODS_CATEGORIES,
  GOODS_UNITS,
  NumericInputValue,
  parseNumericInput,
  toDateInputValue,
} from '../../utils/format';
import {
  getDefaultAvailableMealForDate,
  isMealSlotPassedForDate,
  isSameLocalDate,
  MEAL_WINDOWS,
} from '../../utils/mealTiming';
import { getIstDateStr, getServerNow } from '../../utils/serverTime';

export const NgoFoodRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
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
      setReqFormError('Please enter a valid required quantity (at least 1).');
      return;
    }
    if (typeof estimatedPeople !== 'number' || estimatedPeople < 1) {
      setReqFormError('Please enter a valid estimated people count (at least 1).');
      return;
    }
    if (isMealSlotPassedForDate(mealCategory, requiredDate)) {
      setReqFormError(
        'That meal window has already passed for today. Please select an upcoming meal or pick tomorrow.',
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
        title="My Food Requirements"
        description="Publish meal needs so approved providers can respond using compatible food listings."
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
              <Plus className="h-4 w-4" /> Publish Food Requirement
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
          return (
            <div
              key={req.id}
              className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-navy-900">{req.title}</h3>
                  <p className="text-xs text-[#64716D]">
                    Needed: <strong>{req.requiredQuantity} {req.quantityUnit}</strong> •{' '}
                    {req.mealCategory} • Required Date: {formatDate(req.requiredDate)} •{' '}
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
                      <XCircle className="h-3.5 w-3.5" /> Close
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#64716D]">{req.notes}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs font-medium text-forest-800">
                  Linked Provider Responses / Requests: {responses.length}
                </p>
                {responses.some(
                  (r) => r.initiatedBy === 'PROVIDER' && r.status === 'PENDING',
                ) && (
                  <Link
                    to="/ngo/incoming-donations"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#DFF2E3] px-2.5 py-1 text-xs font-semibold text-[#176B3C] hover:bg-[#CCEAD3]"
                  >
                    Review in Incoming Offers <ArrowRight className="h-3.5 w-3.5" />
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
        title="Publish Food Requirement"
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
                Requirement Title / Food Need *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder="e.g., Community Children's Lunch"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Required Date *</label>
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
                Meal Category *
              </label>
              {requestingForToday && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#5B6763]">
                  <input
                    type="checkbox"
                    checked={showSameDayTimings}
                    onChange={(e) => setShowSameDayTimings(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#126B43]"
                  />
                  Show today&apos;s meal timings
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MEAL_WINDOWS.map((m) => {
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
                          Passed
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
              <label className="block text-xs font-medium text-[#46524E]">Quantity *</label>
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
              <label className="block text-xs font-medium text-[#46524E]">Unit *</label>
              <select
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value as FoodUnit)}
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
              <label className="block text-xs font-medium text-[#46524E]">Est. People *</label>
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
              <label className="block text-xs font-medium text-[#46524E]">Delivery Location *</label>
              <AddressMapHelperButton
                district={currentOrganisation.city}
                currentAddress={location}
                onApplyAddress={setLocation}
                defaultCoords={{
                  latitude: currentOrganisation.latitude,
                  longitude: currentOrganisation.longitude,
                }}
                modalTitle="Pick Food Delivery Location on Map"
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
            <label className="block text-xs font-medium text-[#46524E]">Notes</label>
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
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
            >
              Publish Requirement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const NgoGoodsRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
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
        title="My Goods Requirements"
        description="Publish non-food essential requirements for approved providers to fulfil."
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
              <Plus className="h-4 w-4" /> Publish Goods Requirement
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
          return (
          <div
            key={req.id}
            className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-2"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-navy-900">{req.itemName}</h3>
                <p className="text-xs text-[#64716D]">
                  {req.category} • Needed: <strong>{req.requiredQuantity} {req.quantityUnit}</strong>{' '}
                  • By: {formatDate(req.requiredByDate)} • {req.location}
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
                    <XCircle className="h-3.5 w-3.5" /> Close
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-[#64716D]">{req.description}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs font-medium text-forest-800">
                Linked Provider Responses / Requests: {responses.length}
              </p>
              {responses.some(
                (r) => r.initiatedBy === 'PROVIDER' && r.status === 'PENDING',
              ) && (
                <Link
                  to="/ngo/incoming-donations"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#DFF2E3] px-2.5 py-1 text-xs font-semibold text-[#176B3C] hover:bg-[#CCEAD3]"
                >
                  Review in Incoming Offers <ArrowRight className="h-3.5 w-3.5" />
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
        title="Publish Goods Requirement"
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Item Name *</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GoodsCategory)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {GOODS_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Quantity *</label>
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
              <label className="block text-xs font-medium text-[#46524E]">Unit *</label>
              <select
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value as GoodsUnit)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {GOODS_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Required By *</label>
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
              <label className="block text-xs font-medium text-[#46524E]">Location *</label>
              <AddressMapHelperButton
                district={currentOrganisation.city}
                currentAddress={location}
                onApplyAddress={setLocation}
                defaultCoords={{
                  latitude: currentOrganisation.latitude,
                  longitude: currentOrganisation.longitude,
                }}
                modalTitle="Pick Delivery Location on Map"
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
            <label className="block text-xs font-medium text-[#46524E]">Description *</label>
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
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white"
            >
              Publish Requirement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
