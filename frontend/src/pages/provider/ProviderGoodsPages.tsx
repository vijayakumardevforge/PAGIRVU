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
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { GoodsCategory, GoodsCondition, GoodsDonation, GoodsUnit } from '../../types';
import {
  blockInvalidIntegerKeys,
  formatGoodsCategoryLabel,
  formatGoodsCondition,
  formatQuantityUnit,
  getGoodsCategories,
  GOODS_UNITS,
  getGoodsAllocatedQuantity,
  getGoodsRemainingQuantity,
  NumericInputValue,
  parseNumericInput,
  toDateInputValue,
} from '../../utils/format';

export const ProviderGoodsDonationsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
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
        tr(
          `Total quantity must be at least ${Math.max(1, allocated)} ${formatQuantityUnit(editItem.quantityUnit, language)}.`,
          `மொத்த அளவு குறைந்தது ${Math.max(1, allocated)} ${formatQuantityUnit(editItem.quantityUnit, language)} இருக்க வேண்டும்.`,
        ),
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
        title={tr('My Goods & Gifts Donations', 'எனது பொருட்கள் & பரிசு நன்கொடைகள்')}
        description={tr(
          'Publish and manage essential non-food items such as blankets, books, clothes, and stationery.',
          'போர்வைகள், புத்தகங்கள், உடைகள் மற்றும் எழுதுபொருட்கள் போன்ற அத்தியாவசிய உணவு அல்லாத பொருட்களை வெளியிட்டு நிர்வகிக்கவும்.',
        )}
        actions={
          canDonate && currentOrganisation.offersGoods ? (
            <Link
              to="/provider/goods-donations/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              <Plus className="h-4 w-4" /> {tr('Add Goods Donation', 'பொருட்கள் நன்கொடை சேர்')}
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
          {tr('All Categories', 'அனைத்து வகைகள்')}
        </button>
        {getGoodsCategories(language).map((c) => (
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
          title={tr('No goods listings found', 'பொருட்கள் பட்டியல்கள் எதுவும் இல்லை')}
          description={tr(
            'Create a goods donation listing when your organisation has useful items to contribute.',
            'உங்கள் நிறுவனத்திடம் பகிர பயனுள்ள பொருட்கள் இருக்கும்போது பொருட்கள் நன்கொடைப் பட்டியலை உருவாக்கவும்.',
          )}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {myGoods.map((offer) => {
            const allocated = getGoodsAllocatedQuantity(offer.id, state.goodsDonationRequests);
            const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
            const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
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
                    <StatusBadge
                      status="PENDING"
                      label={formatGoodsCategoryLabel(offer.category, language)}
                    />
                    <StatusBadge status={offer.status} />
                    <span className="rounded bg-[#F1F5F3] px-2 py-0.5 text-[11px] text-[#46524E]">
                      {tr('Condition:', 'நிலை:')} {formatGoodsCondition(offer.condition, language)}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-navy-900">{offer.itemName}</h3>
                  <p className="text-xs text-[#64716D]">{offer.description}</p>
                  <div className="flex justify-between rounded-lg bg-[#F7F8F6] p-3 text-xs">
                    <span>
                      {tr('Total:', 'மொத்தம்:')} <strong>{offer.totalQuantity}</strong> {unitLabel}
                    </span>
                    <span>
                      {tr('Allocated:', 'ஒதுக்கியது:')} <strong>{allocated}</strong> •{' '}
                      {tr('Left:', 'மீதம்:')} <strong className="text-forest-800">{remaining}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/provider/goods-donations/${offer.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <Eye className="h-3.5 w-3.5" /> {tr('View Details', 'விவரம் பார்')}
                    </Link>
                    {offer.status !== 'CLOSED' && (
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
                          <XCircle className="h-3.5 w-3.5" /> {tr('Close', 'மூடு')}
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
        title={tr('Edit Goods Donation Listing', 'பொருட்கள் நன்கொடைப் பட்டியலைத் திருத்து')}
        maxWidth="md"
      >
        <form onSubmit={handleEditSave} className="space-y-4">
          {editError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {editError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Item Name *', 'பொருளின் பெயர் *')}
            </label>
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
              {tr('Total Quantity', 'மொத்த அளவு')} (
              {editItem ? formatQuantityUnit(editItem.quantityUnit, language) : ''}) *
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
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Description *', 'விளக்கம் *')}
            </label>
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
        title={tr('Close Goods Listing?', 'பொருட்கள் பட்டியலை மூடவா?')}
        message={tr(
          `Close "${closeTarget?.itemName}"?`,
          `"${closeTarget?.itemName}" பட்டியலை மூடவா?`,
        )}
        confirmLabel={tr('Close Listing', 'பட்டியலை மூடு')}
        tone="danger"
      />
    </div>
  );
};

export const ProviderAddGoodsPage: React.FC = () => {
  const { currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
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
        title={tr('Add Goods / Gifts Donation', 'பொருட்கள் / பரிசு நன்கொடை சேர்')}
        description={tr(
          'List clothes, blankets, books, stationery, toys, or household essentials.',
          'உடைகள், போர்வைகள், புத்தகங்கள், எழுதுபொருட்கள், பொம்மைகள் அல்லது வீட்டு அத்தியாவசியப் பொருட்களைப் பட்டியலிடவும்.',
        )}
      />
      <OrgStatusGateBanner />
      {!canDonate ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          {tr(
            'Goods listing creation requires an APPROVED and ACTIVE provider organisation with Offers Goods enabled.',
            'பொருட்கள் பட்டியல் உருவாக்க APPROVED மற்றும் ACTIVE Status உடன் பொருட்கள் வழங்கல் இயக்கப்பட்ட Provider நிறுவனம் தேவை.',
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Item Name *', 'பொருளின் பெயர் *')}
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder={tr(
                  'e.g., School Stationery Kits or Fleece Blankets',
                  'எ.கா., பள்ளி எழுதுபொருள் தொகுப்புகள் அல்லது போர்வைகள்',
                )}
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

          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('Description *', 'விளக்கம் *')}
            </label>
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
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Condition *', 'நிலை *')}
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as GoodsCondition)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                <option value="NEW">{tr('New', 'புதியது')}</option>
                <option value="USED">{tr('Used', 'பயன்படுத்தியது')}</option>
              </select>
            </div>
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
                value={totalQuantity}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) => setTotalQuantity(parseNumericInput(e.target.value, { max: 100000 }))}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Controlled Unit *', 'அலகு (Unit) *')}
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
                {tr('Available Date *', 'கிடைக்கும் தேதி *')}
              </label>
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
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Dispatch Location *', 'அனுப்பும் முகவரி *')}
              </label>
              <AddressMapHelperButton
                district={currentOrganisation.city}
                currentAddress={location}
                onApplyAddress={setLocation}
                defaultCoords={{
                  latitude: currentOrganisation.latitude,
                  longitude: currentOrganisation.longitude,
                }}
                modalTitle={tr('Pick Dispatch Location on Map', 'வரைபடத்தில் அனுப்பும் இடத்தைத் தேர்வு செய்')}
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
              {tr('Cancel', 'ரத்து')}
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-[#126B43] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0E5837]"
            >
              {tr('Publish Goods Listing', 'பொருட்கள் பட்டியலை வெளியிடு')}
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
  const { tr, language } = useLanguage();
  const offer = state.goodsDonations.find((g) => g.id === id);
  if (!offer) {
    return (
      <p className="text-sm text-[#64716D]">
        {tr('Goods listing not found.', 'பொருட்கள் பட்டியல் கிடைக்கவில்லை.')}
      </p>
    );
  }

  const reqs = state.goodsDonationRequests.filter((r) => r.goodsDonationId === offer.id);
  const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
  const unitLabel = formatQuantityUnit(offer.quantityUnit, language);

  return (
    <div className="space-y-6">
      <Link
        to="/provider/goods-donations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> {tr('Back to My Goods Donations', 'எனது பொருட்கள் நன்கொடைகளுக்குத் திரும்பு')}
      </Link>
      <div className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] grid grid-cols-1 md:grid-cols-12">
        <img
          src={offer.imageUrl || PAGIRVU_IMAGES.goods}
          alt={offer.itemName}
          className="h-60 w-full object-cover md:col-span-5 md:h-full"
        />
        <div className="p-6 md:col-span-7 space-y-3">
          <div className="flex flex-wrap gap-2">
            <StatusBadge
              status="PENDING"
              label={formatGoodsCategoryLabel(offer.category, language)}
            />
            <StatusBadge status={offer.status} />
          </div>
          <h1 className="text-2xl font-bold text-navy-900">{offer.itemName}</h1>
          <p className="text-sm text-[#64716D]">{offer.description}</p>
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-4 text-xs">
            <div>
              <span className="text-[#64716D]">{tr('Total / Remaining', 'மொத்தம் / மீதம்')}</span>
              <p className="font-bold text-navy-900">
                {offer.totalQuantity} / {remaining} {unitLabel}
              </p>
            </div>
            <div>
              <span className="text-[#64716D] flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {tr('Location', 'இடம்')}
              </span>
              <p className="font-medium">{offer.location}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-5 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <h2 className="mb-3 text-base font-semibold text-navy-900">
          {tr('Linked NGO Requests', 'இணைக்கப்பட்ட NGO கோரிக்கைகள்')} ({reqs.length})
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
                  <strong>{ngo?.name}</strong> • {tr('Proposed:', 'கோரிய அளவு:')} {r.proposedQuantity}{' '}
                  {unitLabel}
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
