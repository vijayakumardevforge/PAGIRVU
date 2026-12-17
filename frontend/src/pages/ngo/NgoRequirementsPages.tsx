import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, XCircle } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { FoodUnit, GoodsCategory, GoodsUnit, MealCategory } from '../../types';
import {
  FOOD_UNITS,
  formatDate,
  GOODS_CATEGORIES,
  GOODS_UNITS,
  MEAL_CATEGORIES,
  toDateInputValue,
} from '../../utils/format';

export const NgoFoodRequirementsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [openCreate, setOpenCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [mealCategory, setMealCategory] = useState<MealCategory>('LUNCH');
  const [requiredDate, setRequiredDate] = useState(() =>
    toDateInputValue(new Date(Date.now() + 3 * 86400000)),
  );
  const [requiredQuantity, setRequiredQuantity] = useState(50);
  const [quantityUnit, setQuantityUnit] = useState<FoodUnit>('SERVINGS');
  const [estimatedPeople, setEstimatedPeople] = useState(50);
  const [location, setLocation] = useState(currentOrganisation?.address ?? '');
  const [notes, setNotes] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const myReqs = state.foodRequirements.filter(
    (r) => r.ngoOrganisationId === currentOrganisation.id,
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createFoodOrGoodsRequirement({
        donationType: 'FOOD',
        title: title.trim(),
        mealCategory,
        requiredDate,
        requiredQuantity,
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
              onClick={() => setOpenCreate(true)}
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
        onClose={() => setOpenCreate(false)}
        title="Publish Food Requirement"
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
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
              <label className="block text-xs font-medium text-[#46524E]">Meal Category *</label>
              <select
                value={mealCategory}
                onChange={(e) => setMealCategory(e.target.value as MealCategory)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                {MEAL_CATEGORIES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Required Date *</label>
              <input
                type="date"
                required
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Quantity *</label>
              <input
                type="number"
                min={1}
                required
                value={requiredQuantity}
                onChange={(e) => setRequiredQuantity(Number(e.target.value))}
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
                required
                value={estimatedPeople}
                onChange={(e) => setEstimatedPeople(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#46524E]">Delivery Location *</label>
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
  const [requiredQuantity, setRequiredQuantity] = useState(50);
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
              onClick={() => setOpenCreate(true)}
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
                required
                value={requiredQuantity}
                onChange={(e) => setRequiredQuantity(Number(e.target.value))}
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
            <label className="block text-xs font-medium text-[#46524E]">Location *</label>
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
