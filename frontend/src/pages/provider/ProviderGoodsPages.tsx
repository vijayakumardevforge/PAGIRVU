import React, { useState } from 'react';
import { ArrowLeft, Edit2, Eye, MapPin, Package, Plus, XCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { EmptyState } from '../../components/common/EmptyState';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog, Modal } from '../../components/dialogs/Modal';
import { AddressMapHelperButton } from '../../components/maps/AddressMapHelperModal';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { GoodsCategory, GoodsCondition, GoodsDonation, GoodsUnit } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatGoodsCondition,
  GOODS_CATEGORIES,
  GOODS_UNITS,
  getGoodsAllocatedQuantity,
  getGoodsRemainingQuantity,
  NumericInputValue,
  parseNumericInput,
  toDateInputValue,
} from '../../utils/format';

export const ProviderGoodsDonationsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const [catFilter, setCatFilter] = useState('ALL');
  const [editItem, setEditItem] = useState<GoodsDonation | null>(null);
  const [closeTarget, setCloseTarget] = useState<GoodsDonation | null>(null);

  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState<NumericInputValue>(1);
  const [editDesc, setEditDesc] = useState('');
  const [editError, setEditError] = useState('');

  if (!currentOrganisation || !currentUser) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const myGoods = state.goodsDonations.filter(
    (g) =>
      g.providerOrganisationId === currentOrganisation.id &&
      (catFilter === 'ALL' || g.category === catFilter),
  );

  const openEdit = (g: GoodsDonation) => {
    setEditError('');
    setEditItem(g);
    setEditName(g.itemName);
    setEditQty(g.totalQuantity);
    setEditDesc(g.description);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setEditError('');
    const allocated = getGoodsAllocatedQuantity(editItem.id, state.goodsDonationRequests);
    if (typeof editQty !== 'number' || !Number.isFinite(editQty) || editQty < Math.max(1, allocated)) {
      setEditError(
        `Total quantity must be at least ${Math.max(1, allocated)} ${editItem.quantityUnit}.`,
      );
      return;
    }
    const ok = await runAsyncAction(() =>
      pagirvuApiService.updateGoodsOffer(editItem.id, {
        itemName: editName.trim(),
        totalQuantity: editQty,
        description: editDesc.trim(),
      }),
    );
    if (ok) setEditItem(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Goods & Gifts Donations"
        description="Publish and manage essential non-food items such as blankets, books, clothes, and stationery."
        actions={
          canDonate && currentOrganisation.offersGoods ? (
            <Link
              to="/provider/goods-donations/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              <Plus className="h-4 w-4" /> Add Goods Donation
            </Link>
          ) : undefined
        }
      />
      <OrgStatusGateBanner />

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

      {myGoods.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No goods listings found"
          description="Create a goods donation listing when your organisation has useful items to contribute."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {myGoods.map((offer) => {
            const allocated = getGoodsAllocatedQuantity(offer.id, state.goodsDonationRequests);
            const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
            return (
              <div
                key={offer.id}
                className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
              >
                <img
                  src={offer.imageUrl || PAGIRVU_IMAGES.goods}
                  alt={offer.itemName}
                  className="h-40 w-full object-cover"
                />
                <div className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status="PENDING" label={offer.category} />
                    <StatusBadge status={offer.status} />
                    <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] text-[#46524E]">
                      Condition: {formatGoodsCondition(offer.condition)}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-navy-900">{offer.itemName}</h3>
                  <p className="text-xs text-[#64716D]">{offer.description}</p>
                  <div className="flex justify-between rounded-lg bg-[#F7F8F6] p-3 text-xs">
                    <span>
                      Total: <strong>{offer.totalQuantity}</strong> {offer.quantityUnit}
                    </span>
                    <span>
                      Allocated: <strong>{allocated}</strong> • Left:{' '}
                      <strong className="text-forest-800">{remaining}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/provider/goods-donations/${offer.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Details
                    </Link>
                    {offer.status !== 'CLOSED' && (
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
                          <XCircle className="h-3.5 w-3.5" /> Close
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
        title="Edit Goods Donation Listing"
        maxWidth="md"
      >
        <form onSubmit={handleEditSave} className="space-y-4">
          {editError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {editError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Item Name *</label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              Total Quantity ({editItem?.quantityUnit}) *
            </label>
            <input
              type="number"
              min={
                editItem
                  ? Math.max(1, getGoodsAllocatedQuantity(editItem.id, state.goodsDonationRequests))
                  : 1
              }
              max={100000}
              required
              placeholder="1–100000"
              value={editQty}
              onKeyDown={blockInvalidIntegerKeys}
              onChange={(e) => setEditQty(parseNumericInput(e.target.value, { max: 100000 }))}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Description *</label>
            <textarea
              rows={3}
              required
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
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
      </Modal>

      <ConfirmDialog
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={() => {
          if (closeTarget) {
            void runAsyncAction(() =>
              pagirvuApiService.updateGoodsOffer(closeTarget.id, { status: 'CLOSED' }),
            );
          }
        }}
        title="Close Goods Listing?"
        message={`Close "${closeTarget?.itemName}"?`}
        confirmLabel="Close Listing"
        tone="danger"
      />
    </div>
  );
};

export const ProviderAddGoodsPage: React.FC = () => {
  const { currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const navigate = useNavigate();

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<GoodsCategory>('BLANKETS');
  const [condition, setCondition] = useState<GoodsCondition>('NEW');
  const [description, setDescription] = useState('');
  const [totalQuantity, setTotalQuantity] = useState<NumericInputValue>(40);
  const [quantityUnit, setQuantityUnit] = useState<GoodsUnit>('PIECES');
  const [availabilityDate, setAvailabilityDate] = useState(() => toDateInputValue(new Date()));
  const [location, setLocation] = useState(currentOrganisation?.address ?? '');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE' &&
    currentOrganisation.offersGoods;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof totalQuantity !== 'number' || !Number.isFinite(totalQuantity) || totalQuantity < 1) {
      return;
    }
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createGoodsOffer({
        itemName: itemName.trim(),
        category,
        description: description.trim(),
        condition,
        totalQuantity,
        quantityUnit,
        availabilityDate,
        location: location.trim(),
        district: currentOrganisation.city,
      }),
    );
    if (ok) navigate('/provider/goods-donations');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add Goods / Gifts Donation"
        description="List clothes, blankets, books, stationery, toys, or household essentials."
      />
      <OrgStatusGateBanner />
      {!canDonate ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          Goods listing creation requires an <strong>APPROVED</strong> and <strong>ACTIVE</strong>{' '}
          provider organisation with <strong>Offers Goods</strong> enabled.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#46524E]">Item Name *</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder="e.g., School Stationery Kits or Fleece Blankets"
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

          <div>
            <label className="block text-xs font-medium text-[#46524E]">Description *</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Condition *</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as GoodsCondition)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                <option value="NEW">New</option>
                <option value="USED">Used</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Quantity *</label>
              <input
                type="number"
                min={1}
                max={100000}
                required
                placeholder="1–100000"
                value={totalQuantity}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) => setTotalQuantity(parseNumericInput(e.target.value, { max: 100000 }))}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">Controlled Unit *</label>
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
              <label className="block text-xs font-medium text-[#46524E]">Available Date *</label>
              <input
                type="date"
                required
                value={availabilityDate}
                onChange={(e) => setAvailabilityDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#46524E]">Dispatch Location *</label>
              <AddressMapHelperButton
                district={currentOrganisation.city}
                currentAddress={location}
                onApplyAddress={setLocation}
                defaultCoords={{
                  latitude: currentOrganisation.latitude,
                  longitude: currentOrganisation.longitude,
                }}
                modalTitle="Pick Dispatch Location on Map"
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

          <div className="flex justify-end gap-2">
            <Link
              to="/provider/goods-donations"
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-sm font-medium text-[#46524E]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0E5837]"
            >
              Publish Goods Listing
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export const ProviderGoodsDetailPage: React.FC = () => {
  const { id } = useParams();
  const { state } = useDemoApp();
  const offer = state.goodsDonations.find((g) => g.id === id);
  if (!offer) return <p className="text-sm text-[#64716D]">Goods listing not found.</p>;

  const reqs = state.goodsDonationRequests.filter((r) => r.goodsDonationId === offer.id);
  const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);

  return (
    <div className="space-y-6">
      <Link
        to="/provider/goods-donations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Goods Donations
      </Link>
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] grid grid-cols-1 md:grid-cols-12">
        <img
          src={offer.imageUrl || PAGIRVU_IMAGES.goods}
          alt={offer.itemName}
          className="h-60 w-full object-cover md:col-span-5 md:h-full"
        />
        <div className="p-6 md:col-span-7 space-y-3">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="PENDING" label={offer.category} />
            <StatusBadge status={offer.status} />
          </div>
          <h1 className="text-2xl font-bold text-navy-900">{offer.itemName}</h1>
          <p className="text-sm text-[#64716D]">{offer.description}</p>
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-4 text-xs">
            <div>
              <span className="text-[#64716D]">Total / Remaining</span>
              <p className="font-bold text-navy-900">
                {offer.totalQuantity} / {remaining} {offer.quantityUnit}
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

      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <h2 className="mb-3 text-base font-semibold text-navy-900">
          Linked NGO Requests ({reqs.length})
        </h2>
        <div className="space-y-2.5">
          {reqs.map((r) => {
            const ngo = state.organisations.find((o) => o.id === r.ngoOrganisationId);
            return (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-lg border border-[#E5E9E6] p-3 text-xs"
              >
                <span>
                  <strong>{ngo?.name}</strong> • Proposed: {r.proposedQuantity} {offer.quantityUnit}
                </span>
                <StatusBadge status={r.status} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
