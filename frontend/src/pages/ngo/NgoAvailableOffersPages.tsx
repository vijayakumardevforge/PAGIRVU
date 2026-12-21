import React, { useState } from 'react';
import { AlertTriangle, Clock, Eye, MapPin, Search, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FoodDistanceInfoCard } from '../../components/common/FoodDistanceInfoCard';
import { DirectContactInfoBox } from '../../components/common/DirectContactInfoBox';
import { VerificationLockedCard } from '../../components/common/VerificationLockedCard';
import { estimateFoodDistanceBetweenDistricts } from '../../utils/tnDistricts';
import { Modal } from '../../components/dialogs/Modal';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import {
  FoodDonation,
  GoodsDonation,
  RequestInitiator,
  RequestStatus,
} from '../../types';
import {
  blockInvalidIntegerKeys,
  formatDateTime,
  formatGoodsCategoryLabel,
  formatGoodsCondition,
  formatMealCategoryLabel,
  formatQuantityUnit,
  formatServingArrangement,
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsCategories,
  getGoodsRemainingQuantity,
  isFoodExpired,
  NumericInputValue,
  parseNumericInput,
} from '../../utils/format';

interface MinimalOfferRequestRef {
  ngoOrganisationId: string;
  initiatedBy: RequestInitiator;
  status: RequestStatus;
}

interface OfferRequestMeta {
  totalActivePending: number;
  hasOtherPending: boolean;
  isRequested: boolean;
  myActiveReq: MinimalOfferRequestRef | null;
  myProviderOffer: boolean;
}

function getOfferRequestMeta(
  serverActiveRequestCount: number | undefined,
  ngoOrganisationId: string,
  requestsForOffer: MinimalOfferRequestRef[],
): OfferRequestMeta {
  const myActiveReq =
    requestsForOffer.find(
      (r) =>
        r.ngoOrganisationId === ngoOrganisationId &&
        (r.status === 'PENDING' || r.status === 'REVISION_PROPOSED' || r.status === 'ACCEPTED'),
    ) ?? null;
  const myPendingCount =
    myActiveReq && (myActiveReq.status === 'PENDING' || myActiveReq.status === 'REVISION_PROPOSED')
      ? 1
      : 0;
  const otherPendingInState = requestsForOffer.filter(
    (r) =>
      r.ngoOrganisationId !== ngoOrganisationId &&
      (r.status === 'PENDING' || r.status === 'REVISION_PROPOSED'),
  ).length;
  const totalActivePending = Math.max(
    serverActiveRequestCount ?? 0,
    myPendingCount + otherPendingInState,
  );
  const myProviderOffer =
    Boolean(myActiveReq) &&
    myActiveReq?.initiatedBy === 'PROVIDER' &&
    (myActiveReq.status === 'PENDING' || myActiveReq.status === 'REVISION_PROPOSED');

  return {
    totalActivePending,
    hasOtherPending: totalActivePending > myPendingCount,
    isRequested: totalActivePending > 0,
    myActiveReq,
    myProviderOffer,
  };
}

interface AlreadyRequestedConfirmModalProps {
  open: boolean;
  itemTitle: string;
  itemKind: 'food' | 'goods';
  pendingCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

const AlreadyRequestedConfirmModal: React.FC<AlreadyRequestedConfirmModalProps> = ({
  open,
  itemTitle,
  itemKind,
  pendingCount,
  onCancel,
  onConfirm,
}) => {
  const { tr } = useLanguage();
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={
        itemKind === 'food'
          ? tr('Already Requested Food', 'ஏற்கனவே கோரப்பட்ட உணவு')
          : tr('Already Requested Goods', 'ஏற்கனவே கோரப்பட்ட பொருட்கள்')
      }
      subtitle={itemTitle}
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#F6DFB0] bg-[#FFF0D2]/70 p-3.5 text-xs text-[#7B4F08]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#94600A]" />
          <div className="space-y-1">
            <p className="font-semibold text-[#182329]">
              {itemKind === 'food'
                ? tr('Already someone requested this food.', 'இந்த உணவை ஏற்கனவே வேறொருவர் கோரியுள்ளார்.')
                : tr('Already someone requested this goods.', 'இந்தப் பொருட்களை ஏற்கனவே வேறொருவர் கோரியுள்ளார்.')}
            </p>
            <p>
              {tr(
                `There ${pendingCount === 1 ? 'is currently 1 pending request' : `are currently ${pendingCount} pending requests`} with the donor for this listing. You can still submit your request, and the donor will review or split available quantity.`,
                `இந்தப் பட்டியலுக்கு Donor-இடம் தற்போது ${pendingCount} நிலுவை கோரிக்கை(கள்) உள்ளன. இருப்பினும் நீங்கள் உங்கள் கோரிக்கையைச் சமர்ப்பிக்கலாம்; Donor கிடைக்கும் அளவைப் பரிசீலிப்பார் அல்லது பிரித்து வழங்குவார்.`,
              )}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
          >
            {tr('Cancel', 'ரத்து')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#B45309] px-4 py-2 text-xs font-semibold text-white hover:bg-[#92400E]"
          >
            {itemKind === 'food'
              ? tr('Request Food Anyway', 'இருப்பினும் உணவு கோரு')
              : tr('Request Goods Anyway', 'இருப்பினும் பொருட்கள் கோரு')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

interface SelfRequestNoticeModalProps {
  notice: {
    title: string;
    message: string;
    targetPath: string;
    targetLabel: string;
  } | null;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

const SelfRequestNoticeModal: React.FC<SelfRequestNoticeModalProps> = ({
  notice,
  onClose,
  onNavigate,
}) => {
  const { tr } = useLanguage();
  return (
    <Modal open={Boolean(notice)} onClose={onClose} title={notice?.title ?? ''} maxWidth="md">
      {notice && (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#46524E]">{notice.message}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium text-[#46524E]"
            >
              {tr('Close', 'மூடு')}
            </button>
            <button
              type="button"
              onClick={() => {
                const path = notice.targetPath;
                onClose();
                onNavigate(path);
              }}
              className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              {notice.targetLabel}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export const NgoAvailableFoodPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SURPLUS' | 'PLANNED'>('ALL');
  const [requestStatusFilter, setRequestStatusFilter] = useState<'ALL' | 'ACTIVE' | 'REQUESTED'>('ALL');
  const [detailOffer, setDetailOffer] = useState<FoodDonation | null>(null);
  const [requestOffer, setRequestOffer] = useState<FoodDonation | null>(null);
  const [confirmRequestedOffer, setConfirmRequestedOffer] = useState<{
    offer: FoodDonation;
    remaining: number;
    pendingCount: number;
  } | null>(null);
  const [selfReqNotice, setSelfReqNotice] = useState<{
    title: string;
    message: string;
    targetPath: string;
    targetLabel: string;
  } | null>(null);
  const [reqQty, setReqQty] = useState<NumericInputValue>(1);
  const [linkedReqId, setLinkedReqId] = useState('');
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getProviderOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getProviderName = (id: string) => getProviderOrg(id)?.name ?? id;

  const isFoodWithinReach = (
    f: FoodDonation,
    providerCity?: string,
    providerLat?: number | null,
    providerLon?: number | null,
  ): boolean => {
    const estimate = estimateFoodDistanceBetweenDistricts(
      f.district ?? providerCity ?? f.location,
      currentOrganisation.city,
      {
        providerLat: f.latitude ?? providerLat ?? null,
        providerLon: f.longitude ?? providerLon ?? null,
        ngoLat: currentOrganisation.latitude ?? null,
        ngoLon: currentOrganisation.longitude ?? null,
      },
    );
    if (estimate.isSameDistrict) {
      return true;
    }
    if (!f.allowCrossDistrict || !f.maxTransportDistanceKm || f.maxTransportDistanceKm <= 0) {
      return false;
    }
    return estimate.distanceKm !== null && estimate.distanceKm <= f.maxTransportDistanceKm;
  };

  const matchingOffers = state.foodDonations.filter((f) => {
    const provider = state.organisations.find((o) => o.id === f.providerOrganisationId);
    if (!provider || provider.verificationStatus !== 'APPROVED' || provider.organisationStatus !== 'ACTIVE') {
      return false;
    }
    if (!isFoodWithinReach(f, provider.city, provider.latitude, provider.longitude)) {
      return false;
    }
    const matchType = typeFilter === 'ALL' || f.foodType === typeFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      f.foodName.toLowerCase().includes(q) ||
      f.location.toLowerCase().includes(q) ||
      provider.city.toLowerCase().includes(q) ||
      provider.name.toLowerCase().includes(q);
    return matchType && matchSearch;
  });

  const activeMatchingOffers = matchingOffers
    .filter((f) => {
      const effectiveStatus = getEffectiveFoodStatus(f, state.foodDonationRequests);
      const rem = getFoodRemainingQuantity(f, state.foodDonationRequests);
      return effectiveStatus !== 'CLOSED' && effectiveStatus !== 'EXPIRED' && rem > 0;
    })
    .sort((a, b) => {
      const provA = getProviderOrg(a.providerOrganisationId);
      const provB = getProviderOrg(b.providerOrganisationId);
      const distA = estimateFoodDistanceBetweenDistricts(
        a.district ?? provA?.city ?? a.location,
        currentOrganisation.city,
        {
          providerLat: a.latitude ?? provA?.latitude ?? null,
          providerLon: a.longitude ?? provA?.longitude ?? null,
          ngoLat: currentOrganisation.latitude ?? null,
          ngoLon: currentOrganisation.longitude ?? null,
        },
      );
      const distB = estimateFoodDistanceBetweenDistricts(
        b.district ?? provB?.city ?? b.location,
        currentOrganisation.city,
        {
          providerLat: b.latitude ?? provB?.latitude ?? null,
          providerLon: b.longitude ?? provB?.longitude ?? null,
          ngoLat: currentOrganisation.latitude ?? null,
          ngoLon: currentOrganisation.longitude ?? null,
        },
      );
      if (distA.isSameDistrict !== distB.isSameDistrict) {
        return distA.isSameDistrict ? -1 : 1;
      }
      return (distA.distanceKm ?? 9999) - (distB.distanceKm ?? 9999);
    });

  const getFoodMeta = (offer: FoodDonation) =>
    getOfferRequestMeta(
      offer.activeRequestCount,
      currentOrganisation.id,
      state.foodDonationRequests.filter((r) => r.foodDonationId === offer.id),
    );

  const requestedCount = activeMatchingOffers.filter((f) => getFoodMeta(f).isRequested).length;
  const unrequestedCount = activeMatchingOffers.length - requestedCount;

  const visibleOffers = activeMatchingOffers.filter((f) => {
    if (requestStatusFilter === 'ACTIVE') return !getFoodMeta(f).isRequested;
    if (requestStatusFilter === 'REQUESTED') return getFoodMeta(f).isRequested;
    return true;
  });

  const openFoodRequestModal = (offer: FoodDonation, remaining: number) => {
    setRequestOffer(offer);
    setReqQty(Math.min(remaining, 30));
    setLinkedReqId('');
  };

  const handleRequestFoodClick = (offer: FoodDonation, remaining: number) => {
    const meta = getFoodMeta(offer);
    if (meta.myProviderOffer) {
      setSelfReqNotice({
        title: tr('Donor Offer Pending in Incoming Offers', 'வரும் வழங்கல்களில் Donor வழங்கல் நிலுவையில் உள்ளது'),
        message: tr(
          'This donor already sent you an offer for this food listing. Open Incoming Offers to accept or decline it directly.',
          'இந்த Donor ஏற்கனவே இந்த உணவுப் பட்டியலுக்கான வழங்கலை உங்களுக்கு அனுப்பியுள்ளார். நேரடியாக ஏற்க அல்லது மறுக்க வரும் வழங்கல்களைத் திறக்கவும்.',
        ),
        targetPath: '/ngo/incoming-donations',
        targetLabel: tr('Open Incoming Offers', 'வரும் வழங்கல்களைத் திற'),
      });
      return;
    }
    if (meta.myActiveReq) {
      setSelfReqNotice({
        title: tr('Already Requested by Your Trust', 'உங்கள் Trust ஏற்கனவே கோரியுள்ளது'),
        message: tr(
          `Your trust already has an active request (${meta.myActiveReq.status}) for "${offer.foodName}".`,
          `உங்கள் Trust ஏற்கனவே "${offer.foodName}"-க்கு செயலில் உள்ள கோரிக்கையை (${meta.myActiveReq.status}) வைத்துள்ளது.`,
        ),
        targetPath: '/ngo/requests',
        targetLabel: tr('View My Requests', 'எனது கோரிக்கைகளைப் பார்'),
      });
      return;
    }
    if (meta.hasOtherPending) {
      setConfirmRequestedOffer({
        offer,
        remaining,
        pendingCount: meta.totalActivePending,
      });
      return;
    }
    openFoodRequestModal(offer, remaining);
  };

  const compatibleMyReqs = requestOffer
    ? state.foodRequirements.filter(
        (r) =>
          r.ngoOrganisationId === currentOrganisation.id &&
          r.quantityUnit === requestOffer.quantityUnit &&
          r.status !== 'CLOSED' &&
          r.status !== 'FULFILLED',
      )
    : [];

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOffer || typeof reqQty !== 'number' || reqQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createDonationRequest({
        donationId: requestOffer.id,
        requestedQuantity: reqQty,
        requestMessage: note,
        requirementId: linkedReqId || undefined,
      }),
    );
    if (ok) {
      setRequestOffer(null);
      setLinkedReqId('');
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Available Food Donations', 'கிடைக்கும் உணவு நன்கொடைகள்')}
        description={tr(
          `Showing active food offers in ${currentOrganisation.city} and nearby districts within each donor's approved transport km limit.`,
          `${currentOrganisation.city} மற்றும் ஒவ்வொரு Donor-இன் அனுமதிக்கப்பட்ட km வரம்பிற்குள் உள்ள அருகிலுள்ள மாவட்டங்களில் கிடைக்கும் உணவு வழங்கல்கள்.`,
        )}
      />
      <OrgStatusGateBanner />

      {!canDonate ? (
        <VerificationLockedCard
          title={tr(
            'Available Food Locked Until Admin Verification',
            'Admin Verification வரை கிடைக்கும் உணவு பூட்டப்பட்டுள்ளது',
          )}
          description={tr(
            'For donor privacy and platform safety, active food listings and pickup addresses remain hidden while your Trust / NGO verification status is pending or inactive. Listings unlock automatically once an Admin approves your account.',
            'Donor தனியுரிமை மற்றும் பாதுகாப்பிற்காக, உங்கள் Trust / NGO Verification நிலை Pending அல்லது செயலிழந்ததாக இருக்கும் வரை உணவுப் பட்டியல்கள் மற்றும் முகவரிகள் மறைக்கப்பட்டிருக்கும். Admin அங்கீகரித்ததும் தானாகத் திறக்கும்.',
          )}
          profilePath="/ngo/profile"
        />
      ) : (
        <>
          <div className="space-y-3 rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr(
                    'Search food name, provider, or location...',
                    'உணவு பெயர், Provider அல்லது இடம் மூலம் தேடுக...',
                  )}
                  className="w-full rounded-lg border border-[#D8DFDA] py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'SURPLUS' | 'PLANNED')}
                className="rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
              >
                <option value="ALL">{tr('All Food Types', 'அனைத்து உணவு வகைகள்')}</option>
                <option value="SURPLUS">{tr('Surplus Food', 'Surplus உணவு')}</option>
                <option value="PLANNED">{tr('Planned Food', 'Planned உணவு')}</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#5B6763]">
                {tr('Request Status:', 'கோரிக்கை Status:')}
              </span>
              {(
                [
                  { key: 'ALL', label: `${tr('All', 'அனைத்தும்')} (${activeMatchingOffers.length})` },
                  {
                    key: 'ACTIVE',
                    label: `${tr('Active — No Requests Yet', 'செயலில் — இன்னும் கோரப்படாதது')} (${unrequestedCount})`,
                  },
                  { key: 'REQUESTED', label: `${tr('Requested', 'கோரப்பட்டவை')} (${requestedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRequestStatusFilter(tab.key)}
                  className={`rounded-full border px-3 py-1 font-semibold transition ${
                    requestStatusFilter === tab.key
                      ? 'border-[#126B43] bg-[#126B43] text-white'
                      : 'border-[#D8DFDA] bg-[#F7F8F6] text-[#46524E] hover:border-[#9EB8AA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleOffers.map((offer) => {
          const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
          const effectiveStatus = getEffectiveFoodStatus(offer, state.foodDonationRequests);
          const donorOrg = getProviderOrg(offer.providerOrganisationId);
          const reqMeta = getFoodMeta(offer);
          const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
          return (
            <div
              key={offer.id}
              className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            >
              <img
                src={offer.imageUrl || PAGIRVU_IMAGES.food}
                alt={offer.foodName}
                className="h-44 w-full object-cover"
              />
              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-forest-800">
                    {getProviderName(offer.providerOrganisationId)}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={offer.foodType} />
                    <StatusBadge
                      status="ACTIVE"
                      label={
                        effectiveStatus === 'PARTIALLY_ALLOCATED'
                          ? tr('ACTIVE • PARTIAL', 'செயலில் • பகுதி')
                          : tr('ACTIVE', 'செயலில்')
                      }
                    />
                    {reqMeta.isRequested && (
                      <StatusBadge
                        status="REQUESTED"
                        label={
                          reqMeta.myProviderOffer
                            ? tr('REQUESTED • OFFER TO YOU', 'கோரப்பட்டது • உங்களுக்கு வழங்கல்')
                            : reqMeta.myActiveReq
                              ? tr('REQUESTED • YOUR TRUST', 'கோரப்பட்டது • உங்கள் Trust')
                              : `${tr('REQUESTED', 'கோரப்பட்டது')} (${reqMeta.totalActivePending})`
                        }
                      />
                    )}
                  </div>
                </div>
                <h3 className="text-base font-bold text-navy-900">{offer.foodName}</h3>
                <p className="text-xs text-[#64716D]">{offer.description}</p>
                <div className="rounded-lg bg-[#F7F8F6] p-3 text-xs space-y-1">
                  <p>
                    {tr('Remaining Available:', 'மீதமுள்ள அளவு:')}{' '}
                    <strong className="text-forest-800">
                      {remaining} {unitLabel}
                    </strong>{' '}
                    ({tr('of', 'மொத்தம்')} {offer.totalQuantity})
                  </p>
                  <p className="flex items-center gap-1 text-[#64716D]">
                    <Clock className="h-3.5 w-3.5" /> {tr('Prepared:', 'தயாரித்தது:')}{' '}
                    {formatDateTime(offer.preparationDatetime)}
                  </p>
                  <p className="flex items-center gap-1 text-rose-700 font-medium">
                    <Clock className="h-3.5 w-3.5" /> {tr('Consume By:', 'நுகர்வு கெடு:')}{' '}
                    {formatDateTime(offer.lastConsumptionDatetime)}
                  </p>
                  <p className="flex items-center gap-1 text-[#64716D]">
                    <MapPin className="h-3.5 w-3.5" /> {offer.location}
                  </p>
                  <p className="text-[#46524E]">
                    {tr('Serving:', 'பரிமாறும் முறை:')}{' '}
                    <span className="font-medium text-navy-900">
                      {formatServingArrangement(
                        offer.servingArrangement,
                        offer.servingArrangementOther,
                        language,
                      )}
                    </span>
                  </p>
                </div>
                <FoodDistanceInfoCard
                  compact
                  providerName={getProviderName(offer.providerOrganisationId)}
                  providerDistrict={offer.district ?? donorOrg?.city}
                  providerLocation={offer.location}
                  providerLatitude={offer.latitude ?? donorOrg?.latitude ?? null}
                  providerLongitude={offer.longitude ?? donorOrg?.longitude ?? null}
                  ngoName={currentOrganisation.name}
                  ngoDistrict={currentOrganisation.city}
                  ngoLatitude={currentOrganisation.latitude ?? null}
                  ngoLongitude={currentOrganisation.longitude ?? null}
                  allowCrossDistrict={Boolean(offer.allowCrossDistrict)}
                  maxTransportDistanceKm={offer.maxTransportDistanceKm ?? null}
                />
                <DirectContactInfoBox
                  roleLabel={tr('Donor Contact Details', 'Donor தொடர்பு விவரங்கள்')}
                  contactPerson={donorOrg?.contactPerson}
                  contactPhone={donorOrg?.contactPhone}
                  contactEmail={donorOrg?.contactEmail}
                  callPrompt={tr(
                    'If you want, you can call the donor number directly to collect more details before requesting.',
                    'கோருவதற்கு முன் மேலும் விவரங்களை அறிய Donor எண்ணுக்கு நேரடியாக அழைக்கலாம்.',
                  )}
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailOffer(offer)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-[#F7F8F6]"
                  >
                    <Eye className="h-3.5 w-3.5" /> {tr('Details', 'விவரம்')}
                  </button>
                  {canDonate && (
                    <button
                      type="button"
                      onClick={() => handleRequestFoodClick(offer, remaining)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white ${
                        reqMeta.hasOtherPending
                          ? 'bg-[#B45309] hover:bg-[#92400E]'
                          : 'bg-[#126B43] hover:bg-[#0E5837]'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" /> {tr('Request Food', 'உணவு கோரு')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {visibleOffers.length === 0 && (
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 text-center text-sm text-[#64716D]">
          {tr(
            'No active food listings are currently available matching your filter.',
            'உங்கள் தேடலுக்குப் பொருந்தும் செயலில் உள்ள உணவுப் பட்டியல்கள் தற்போது இல்லை.',
          )}
        </div>
      )}
        </>
      )}

      <Modal
        open={Boolean(detailOffer)}
        onClose={() => setDetailOffer(null)}
        title={detailOffer?.foodName ?? ''}
        subtitle={detailOffer ? getProviderName(detailOffer.providerOrganisationId) : undefined}
        maxWidth="lg"
      >
        {detailOffer && (
          <div className="space-y-4 text-sm">
            <p className="text-[#64716D]">{detailOffer.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-4 text-xs">
              <div>
                <span className="text-[#64716D]">{tr('Food Type / Meal', 'உணவு வகை / வேளை')}</span>
                <p className="font-semibold">
                  {detailOffer.foodType} • {formatMealCategoryLabel(detailOffer.mealCategory, language)}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">{tr('Remaining Quantity', 'மீதமுள்ள அளவு')}</span>
                <p className="font-bold text-forest-800">
                  {getFoodRemainingQuantity(detailOffer, state.foodDonationRequests)}{' '}
                  {formatQuantityUnit(detailOffer.quantityUnit, language)}
                </p>
              </div>
              <div>
                <span className="text-[#64716D]">{tr('Prepared At', 'தயாரித்த நேரம்')}</span>
                <p className="font-medium">{formatDateTime(detailOffer.preparationDatetime)}</p>
              </div>
              <div>
                <span className="text-[#64716D]">
                  {tr('Last Consumption Deadline', 'இறுதி நுகர்வு கெடு')}
                </span>
                <p className="font-medium text-rose-700">
                  {formatDateTime(detailOffer.lastConsumptionDatetime)}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-[#64716D]">{tr('Serving Arrangement', 'பரிமாறும் முறை')}</span>
                <p className="font-medium text-navy-900">
                  {formatServingArrangement(
                    detailOffer.servingArrangement,
                    detailOffer.servingArrangementOther,
                    language,
                  )}
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-[#64716D]">{tr('Dispatch Address', 'அனுப்பும் முகவரி')}</span>
                <p className="font-medium">{detailOffer.location}</p>
              </div>
            </div>
            <FoodDistanceInfoCard
              providerName={getProviderName(detailOffer.providerOrganisationId)}
              providerDistrict={
                detailOffer.district ?? getProviderOrg(detailOffer.providerOrganisationId)?.city
              }
              providerLocation={detailOffer.location}
              providerLatitude={
                detailOffer.latitude ??
                getProviderOrg(detailOffer.providerOrganisationId)?.latitude ??
                null
              }
              providerLongitude={
                detailOffer.longitude ??
                getProviderOrg(detailOffer.providerOrganisationId)?.longitude ??
                null
              }
              ngoName={currentOrganisation.name}
              ngoDistrict={currentOrganisation.city}
              ngoLatitude={currentOrganisation.latitude ?? null}
              ngoLongitude={currentOrganisation.longitude ?? null}
              allowCrossDistrict={Boolean(detailOffer.allowCrossDistrict)}
              maxTransportDistanceKm={detailOffer.maxTransportDistanceKm ?? null}
            />
            <DirectContactInfoBox
              roleLabel={tr('Donor Contact Details', 'Donor தொடர்பு விவரங்கள்')}
              contactPerson={getProviderOrg(detailOffer.providerOrganisationId)?.contactPerson}
              contactPhone={getProviderOrg(detailOffer.providerOrganisationId)?.contactPhone}
              contactEmail={getProviderOrg(detailOffer.providerOrganisationId)?.contactEmail}
              callPrompt={tr(
                'If you want, you can call the donor number directly to collect more details before requesting.',
                'கோருவதற்கு முன் மேலும் விவரங்களை அறிய Donor எண்ணுக்கு நேரடியாக அழைக்கலாம்.',
              )}
            />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(requestOffer)}
        onClose={() => setRequestOffer(null)}
        title={tr(`Request Food – ${requestOffer?.foodName}`, `உணவு கோரு – ${requestOffer?.foodName}`)}
        subtitle={
          requestOffer
            ? `${tr('Available:', 'கிடைப்பது:')} ${getFoodRemainingQuantity(requestOffer, state.foodDonationRequests)} ${formatQuantityUnit(requestOffer.quantityUnit, language)}`
            : undefined
        }
        maxWidth="md"
      >
        {requestOffer && (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            {getFoodMeta(requestOffer).hasOtherPending && (
              <div className="rounded-lg border border-[#F6DFB0] bg-[#FFF0D2]/70 px-3 py-2 text-xs text-[#7B4F08]">
                <strong>{tr('Already Requested:', 'ஏற்கனவே கோரப்பட்டது:')}</strong>{' '}
                {tr(
                  `Another trust currently has ${getFoodMeta(requestOffer).totalActivePending} pending request(s) on this food. Your request will be queued for the donor.`,
                  `இந்த உணவுக்கு மற்றொரு Trust-இன் ${getFoodMeta(requestOffer).totalActivePending} நிலுவை கோரிக்கை(கள்) உள்ளன. உங்கள் கோரிக்கையும் Donor வரிசையில் சேர்க்கப்படும்.`,
                )}
              </div>
            )}
            <FoodDistanceInfoCard
              providerName={getProviderName(requestOffer.providerOrganisationId)}
              providerDistrict={
                requestOffer.district ?? getProviderOrg(requestOffer.providerOrganisationId)?.city
              }
              providerLocation={requestOffer.location}
              providerLatitude={
                requestOffer.latitude ??
                getProviderOrg(requestOffer.providerOrganisationId)?.latitude ??
                null
              }
              providerLongitude={
                requestOffer.longitude ??
                getProviderOrg(requestOffer.providerOrganisationId)?.longitude ??
                null
              }
              ngoName={currentOrganisation.name}
              ngoDistrict={currentOrganisation.city}
              ngoLatitude={currentOrganisation.latitude ?? null}
              ngoLongitude={currentOrganisation.longitude ?? null}
              allowCrossDistrict={Boolean(requestOffer.allowCrossDistrict)}
              maxTransportDistanceKm={requestOffer.maxTransportDistanceKm ?? null}
              title={tr('Food Location & Distance Before Requesting', 'கோருவதற்கு முன் உணவு இடம் & தூரம்')}
            />
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Requested Quantity', 'கோரும் அளவு')} (
                {formatQuantityUnit(requestOffer.quantityUnit, language)}) *
              </label>
              <input
                type="number"
                min={1}
                max={getFoodRemainingQuantity(requestOffer, state.foodDonationRequests)}
                required
                value={reqQty}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setReqQty(
                    parseNumericInput(e.target.value, {
                      max: getFoodRemainingQuantity(requestOffer, state.foodDonationRequests),
                    }),
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>

            {compatibleMyReqs.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Link to Existing Requirement (Optional)', 'தற்போதைய தேவையுடன் இணை (விருப்பத் தேர்வு)')}
                </label>
                <select
                  value={linkedReqId}
                  onChange={(e) => setLinkedReqId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                >
                  <option value="">
                    {tr('Standalone request (no linked requirement)', 'தனிப்பட்ட கோரிக்கை (தேவையுடன் இணைக்கப்படவில்லை)')}
                  </option>
                  {compatibleMyReqs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.requiredQuantity} {formatQuantityUnit(r.quantityUnit, language)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Note for Provider', 'Provider-க்கான குறிப்பு')}
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                placeholder={tr(
                  'Preferred receiving window or shelter note...',
                  'விரும்பும் பெறும் நேரம் அல்லது காப்பகக் குறிப்பு...',
                )}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestOffer(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                disabled={isFoodExpired(requestOffer) || requestOffer.status === 'CLOSED'}
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {tr('Submit Request', 'கோரிக்கையைச் சமர்ப்பி')}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <AlreadyRequestedConfirmModal
        open={Boolean(confirmRequestedOffer)}
        itemTitle={confirmRequestedOffer?.offer.foodName ?? ''}
        itemKind="food"
        pendingCount={confirmRequestedOffer?.pendingCount ?? 1}
        onCancel={() => setConfirmRequestedOffer(null)}
        onConfirm={() => {
          if (!confirmRequestedOffer) return;
          const target = confirmRequestedOffer;
          setConfirmRequestedOffer(null);
          openFoodRequestModal(target.offer, target.remaining);
        }}
      />

      <SelfRequestNoticeModal
        notice={selfReqNotice}
        onClose={() => setSelfReqNotice(null)}
        onNavigate={navigate}
      />
    </div>
  );
};

export const NgoAvailableGoodsPage: React.FC = () => {
  const { state, currentUser, currentOrganisation, runAsyncAction } = useDemoApp();
  const { tr, language } = useLanguage();
  const navigate = useNavigate();
  const [catFilter, setCatFilter] = useState('ALL');
  const [requestOffer, setRequestOffer] = useState<GoodsDonation | null>(null);
  const [confirmRequestedOffer, setConfirmRequestedOffer] = useState<{
    offer: GoodsDonation;
    remaining: number;
    pendingCount: number;
  } | null>(null);
  const [selfReqNotice, setSelfReqNotice] = useState<{
    title: string;
    message: string;
    targetPath: string;
    targetLabel: string;
  } | null>(null);
  const [reqQty, setReqQty] = useState<NumericInputValue>(1);
  const [linkedReqId, setLinkedReqId] = useState('');
  const [note, setNote] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const canDonate =
    currentOrganisation.verificationStatus === 'APPROVED' &&
    currentOrganisation.organisationStatus === 'ACTIVE';

  const getProviderOrg = (id: string) => state.organisations.find((o) => o.id === id);
  const getProviderName = (id: string) => getProviderOrg(id)?.name ?? id;

  const getGoodsMeta = (offer: GoodsDonation) =>
    getOfferRequestMeta(
      offer.activeRequestCount,
      currentOrganisation.id,
      state.goodsDonationRequests.filter((r) => r.goodsDonationId === offer.id),
    );

  const openGoodsRequestModal = (offer: GoodsDonation, remaining: number) => {
    setRequestOffer(offer);
    setReqQty(Math.min(remaining, 25));
    setLinkedReqId('');
  };

  const handleRequestGoodsClick = (offer: GoodsDonation, remaining: number) => {
    const meta = getGoodsMeta(offer);
    if (meta.myProviderOffer) {
      setSelfReqNotice({
        title: tr(
          'Donor Offer Pending in Incoming Offers',
          'வரும் வழங்கல்களில் Donor வழங்கல் நிலுவையில் உள்ளது',
        ),
        message: tr(
          'This donor already sent you an offer for this goods listing. Open Incoming Offers to accept or decline it directly.',
          'இந்த Donor ஏற்கனவே இந்தப் பொருட்கள் பட்டியலுக்கான வழங்கலை உங்களுக்கு அனுப்பியுள்ளார். நேரடியாக ஏற்க அல்லது மறுக்க வரும் வழங்கல்களைத் திறக்கவும்.',
        ),
        targetPath: '/ngo/incoming-donations',
        targetLabel: tr('Open Incoming Offers', 'வரும் வழங்கல்களைத் திற'),
      });
      return;
    }
    if (meta.myActiveReq) {
      setSelfReqNotice({
        title: tr('Already Requested by Your Trust', 'உங்கள் Trust ஏற்கனவே கோரியுள்ளது'),
        message: tr(
          `Your trust already has an active request (${meta.myActiveReq.status}) for "${offer.itemName}".`,
          `உங்கள் Trust ஏற்கனவே "${offer.itemName}"-க்கு செயலில் உள்ள கோரிக்கையை (${meta.myActiveReq.status}) வைத்துள்ளது.`,
        ),
        targetPath: '/ngo/requests',
        targetLabel: tr('View My Requests', 'எனது கோரிக்கைகளைப் பார்'),
      });
      return;
    }
    if (meta.hasOtherPending) {
      setConfirmRequestedOffer({
        offer,
        remaining,
        pendingCount: meta.totalActivePending,
      });
      return;
    }
    openGoodsRequestModal(offer, remaining);
  };

  const visibleGoods = state.goodsDonations.filter((g) => {
    const provider = state.organisations.find((o) => o.id === g.providerOrganisationId);
    if (!provider || provider.verificationStatus !== 'APPROVED' || provider.organisationStatus !== 'ACTIVE') {
      return false;
    }
    const rem = getGoodsRemainingQuantity(g, state.goodsDonationRequests);
    if (g.status === 'CLOSED' || rem <= 0) return false;
    return catFilter === 'ALL' || g.category === catFilter;
  });

  const compatibleMyReqs = requestOffer
    ? state.goodsRequirements.filter(
        (r) =>
          r.ngoOrganisationId === currentOrganisation.id &&
          r.quantityUnit === requestOffer.quantityUnit &&
          r.status !== 'CLOSED' &&
          r.status !== 'FULFILLED',
      )
    : [];

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOffer || typeof reqQty !== 'number' || reqQty < 1) return;
    const ok = await runAsyncAction(() =>
      pagirvuApiService.createDonationRequest({
        donationId: requestOffer.id,
        requestedQuantity: reqQty,
        requestMessage: note,
        requirementId: linkedReqId || undefined,
      }),
    );
    if (ok) {
      setRequestOffer(null);
      setLinkedReqId('');
      setNote('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Available Goods & Gifts', 'கிடைக்கும் பொருட்கள் & பரிசுகள்')}
        description={tr(
          'Browse essential non-food items offered by approved providers and submit requests.',
          'அங்கீகரிக்கப்பட்ட Providers வழங்கும் அத்தியாவசிய உணவு அல்லாத பொருட்களைப் பார்த்து கோரிக்கைகளைச் சமர்ப்பிக்கவும்.',
        )}
      />
      <OrgStatusGateBanner />

      {!canDonate ? (
        <VerificationLockedCard
          title={tr(
            'Available Goods Locked Until Admin Verification',
            'Admin Verification வரை கிடைக்கும் பொருட்கள் பூட்டப்பட்டுள்ளன',
          )}
          description={tr(
            'Active essential goods listings remain hidden while your Trust / NGO verification status is pending or inactive. Listings unlock automatically once an Admin approves your account.',
            'உங்கள் Trust / NGO Verification நிலை Pending அல்லது செயலிழந்ததாக இருக்கும் வரை பொருட்கள் பட்டியல்கள் மறைக்கப்பட்டிருக்கும். Admin அங்கீகரித்ததும் தானாகத் திறக்கும்.',
          )}
          profilePath="/ngo/profile"
        />
      ) : (
        <>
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {visibleGoods.map((offer) => {
          const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
          const donorOrg = getProviderOrg(offer.providerOrganisationId);
          const reqMeta = getGoodsMeta(offer);
          const unitLabel = formatQuantityUnit(offer.quantityUnit, language);
          return (
            <div
              key={offer.id}
              className="overflow-hidden rounded-[10px] border border-[#E5E9E6] bg-white shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
            >
              <img
                src={offer.imageUrl || PAGIRVU_IMAGES.goods}
                alt={offer.itemName}
                className="h-44 w-full object-cover"
              />
              <div className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-forest-800">
                    {getProviderName(offer.providerOrganisationId)}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge
                      status="PENDING"
                      label={formatGoodsCategoryLabel(offer.category, language)}
                    />
                    <StatusBadge
                      status="ACTIVE"
                      label={
                        offer.status === 'PARTIALLY_ALLOCATED'
                          ? tr('ACTIVE • PARTIAL', 'செயலில் • பகுதி')
                          : tr('ACTIVE', 'செயலில்')
                      }
                    />
                    {reqMeta.isRequested && (
                      <StatusBadge
                        status="REQUESTED"
                        label={
                          reqMeta.myProviderOffer
                            ? tr('REQUESTED • OFFER TO YOU', 'கோரப்பட்டது • உங்களுக்கு வழங்கல்')
                            : reqMeta.myActiveReq
                              ? tr('REQUESTED • YOUR TRUST', 'கோரப்பட்டது • உங்கள் Trust')
                              : `${tr('REQUESTED', 'கோரப்பட்டது')} (${reqMeta.totalActivePending})`
                        }
                      />
                    )}
                  </div>
                </div>
                <h3 className="text-base font-bold text-navy-900">{offer.itemName}</h3>
                <p className="text-xs text-[#64716D]">{offer.description}</p>
                <div className="rounded-lg bg-[#F7F8F6] p-3 text-xs space-y-1">
                  <p>
                    {tr('Available:', 'கிடைப்பது:')}{' '}
                    <strong className="text-forest-800">
                      {remaining} {unitLabel}
                    </strong>{' '}
                    • {tr('Condition:', 'நிலை:')}{' '}
                    <strong>{formatGoodsCondition(offer.condition, language)}</strong>
                  </p>
                  <p className="text-[#64716D]">{offer.location}</p>
                </div>
                <DirectContactInfoBox
                  roleLabel={tr('Donor Contact Details', 'Donor தொடர்பு விவரங்கள்')}
                  contactPerson={donorOrg?.contactPerson}
                  contactPhone={donorOrg?.contactPhone}
                  contactEmail={donorOrg?.contactEmail}
                  callPrompt={tr(
                    'If you want, you can call the donor number directly to collect more details before requesting.',
                    'கோருவதற்கு முன் மேலும் விவரங்களை அறிய Donor எண்ணுக்கு நேரடியாக அழைக்கலாம்.',
                  )}
                />
                {canDonate && (
                  <button
                    type="button"
                    onClick={() => handleRequestGoodsClick(offer, remaining)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-xs font-semibold text-white ${
                      reqMeta.hasOtherPending
                        ? 'bg-[#B45309] hover:bg-[#92400E]'
                        : 'bg-[#126B43] hover:bg-[#0E5837]'
                    }`}
                  >
                    <Send className="h-3.5 w-3.5" /> {tr('Request Goods', 'பொருட்கள் கோரு')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}

      <Modal
        open={Boolean(requestOffer)}
        onClose={() => setRequestOffer(null)}
        title={tr(`Request Goods – ${requestOffer?.itemName}`, `பொருட்கள் கோரு – ${requestOffer?.itemName}`)}
        subtitle={
          requestOffer
            ? `${tr('Available:', 'கிடைப்பது:')} ${getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests)} ${formatQuantityUnit(requestOffer.quantityUnit, language)}`
            : undefined
        }
        maxWidth="md"
      >
        {requestOffer && (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            {getGoodsMeta(requestOffer).hasOtherPending && (
              <div className="rounded-lg border border-[#F6DFB0] bg-[#FFF0D2]/70 px-3 py-2 text-xs text-[#7B4F08]">
                <strong>{tr('Already Requested:', 'ஏற்கனவே கோரப்பட்டது:')}</strong>{' '}
                {tr(
                  `Another trust currently has ${getGoodsMeta(requestOffer).totalActivePending} pending request(s) on these goods. Your request will be queued for the donor.`,
                  `இந்தப் பொருட்களுக்கு மற்றொரு Trust-இன் ${getGoodsMeta(requestOffer).totalActivePending} நிலுவை கோரிக்கை(கள்) உள்ளன. உங்கள் கோரிக்கையும் Donor வரிசையில் சேர்க்கப்படும்.`,
                )}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#46524E]">
                {tr('Requested Quantity', 'கோரும் அளவு')} (
                {formatQuantityUnit(requestOffer.quantityUnit, language)}) *
              </label>
              <input
                type="number"
                min={1}
                max={getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests)}
                required
                value={reqQty}
                onKeyDown={blockInvalidIntegerKeys}
                onChange={(e) =>
                  setReqQty(
                    parseNumericInput(e.target.value, {
                      max: getGoodsRemainingQuantity(requestOffer, state.goodsDonationRequests),
                    }),
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>

            {compatibleMyReqs.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#46524E]">
                  {tr('Link to Existing Requirement (Optional)', 'தற்போதைய தேவையுடன் இணை (விருப்பத் தேர்வு)')}
                </label>
                <select
                  value={linkedReqId}
                  onChange={(e) => setLinkedReqId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                >
                  <option value="">{tr('Standalone request', 'தனிப்பட்ட கோரிக்கை')}</option>
                  {compatibleMyReqs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.itemName} ({r.requiredQuantity} {formatQuantityUnit(r.quantityUnit, language)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#46524E]">{tr('Note', 'குறிப்பு')}</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestOffer(null)}
                className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-xs font-medium"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                disabled={requestOffer.status === 'CLOSED'}
                className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {tr('Submit Request', 'கோரிக்கையைச் சமர்ப்பி')}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <AlreadyRequestedConfirmModal
        open={Boolean(confirmRequestedOffer)}
        itemTitle={confirmRequestedOffer?.offer.itemName ?? ''}
        itemKind="goods"
        pendingCount={confirmRequestedOffer?.pendingCount ?? 1}
        onCancel={() => setConfirmRequestedOffer(null)}
        onConfirm={() => {
          if (!confirmRequestedOffer) return;
          const target = confirmRequestedOffer;
          setConfirmRequestedOffer(null);
          openGoodsRequestModal(target.offer, target.remaining);
        }}
      />

      <SelfRequestNoticeModal
        notice={selfReqNotice}
        onClose={() => setSelfReqNotice(null)}
        onNavigate={navigate}
      />
    </div>
  );
};
