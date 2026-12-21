import React, { useMemo } from 'react';
import {
  Activity,
  Building2,
  Calendar,
  Eye,
  FileText,
  Landmark,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Organisation, VerificationDocument } from '../../types';
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  getDocumentTypeLabel,
  getVerificationStatusLabel,
} from '../../utils/format';
import { StatusBadge } from './StatusBadge';
import { DualPinRouteMap } from '../maps/PagirvuMapComponents';
import { TrustDonationDetailsCard } from './TrustDonationDetailsCard';

interface OrganisationFullProfileSectionsProps {
  organisation: Organisation;
  documents: VerificationDocument[];
  allowDocumentView: boolean;
  onPreviewDocument?: (doc: VerificationDocument) => void;
  compact?: boolean;
}

export const OrganisationFullProfileSections: React.FC<
  OrganisationFullProfileSectionsProps
> = ({
  organisation,
  documents,
  allowDocumentView,
  onPreviewDocument,
  compact = false,
}) => {
  const { state } = useDemoApp();
  const { tr, language } = useLanguage();

  const ownerUser = useMemo(
    () =>
      state.users.find(
        (u) => u.organisationId === organisation.id || u.id === organisation.ownerUserId,
      ) ?? null,
    [state.users, organisation.id, organisation.ownerUserId],
  );

  const activity = useMemo(() => {
    if (organisation.organisationType === 'PROVIDER') {
      const foodOffers = state.foodDonations.filter(
        (d) => d.providerOrganisationId === organisation.id,
      );
      const goodsOffers = state.goodsDonations.filter(
        (d) => d.providerOrganisationId === organisation.id,
      );
      const foodIds = new Set(foodOffers.map((d) => d.id));
      const goodsIds = new Set(goodsOffers.map((d) => d.id));
      const matchingFoodReqIds = new Set(
        state.foodDonationRequests
          .filter((r) => foodIds.has(r.foodDonationId))
          .map((r) => r.id),
      );
      const matchingGoodsReqIds = new Set(
        state.goodsDonationRequests
          .filter((r) => goodsIds.has(r.goodsDonationId))
          .map((r) => r.id),
      );
      const incomingReqs = matchingFoodReqIds.size + matchingGoodsReqIds.size;
      const handovers =
        state.foodHandovers.filter((h) => matchingFoodReqIds.has(h.foodDonationRequestId)).length +
        state.goodsHandovers.filter((h) => matchingGoodsReqIds.has(h.goodsDonationRequestId)).length;
      const moneyLogs = state.moneyDonations.filter(
        (m) => m.donorOrganisationId === organisation.id,
      ).length;
      return [
        { label: tr('Food Donations Listed', 'பதிவிட்ட உணவு நன்கொடைகள்'), value: foodOffers.length },
        { label: tr('Goods Donations Listed', 'பதிவிட்ட பொருள் நன்கொடைகள்'), value: goodsOffers.length },
        { label: tr('NGO Requests Received', 'வந்த NGO கோரிக்கைகள்'), value: incomingReqs },
        { label: tr('Handovers Recorded', 'ஒப்படைப்புப் பதிவுகள்'), value: handovers },
        { label: tr('Money Contributions Logged', 'பண உதவிப் பதிவுகள்'), value: moneyLogs },
      ];
    }

    const myFoodReqs = state.foodDonationRequests.filter(
      (r) => r.ngoOrganisationId === organisation.id,
    );
    const myGoodsReqs = state.goodsDonationRequests.filter(
      (r) => r.ngoOrganisationId === organisation.id,
    );
    const myFoodReqIds = new Set(myFoodReqs.map((r) => r.id));
    const myGoodsReqIds = new Set(myGoodsReqs.map((r) => r.id));
    const publishedNeeds =
      state.foodRequirements.filter((n) => n.ngoOrganisationId === organisation.id).length +
      state.goodsRequirements.filter((n) => n.ngoOrganisationId === organisation.id).length;
    const myFoodHandovers = state.foodHandovers.filter((h) =>
      myFoodReqIds.has(h.foodDonationRequestId),
    );
    const myGoodsHandovers = state.goodsHandovers.filter((h) =>
      myGoodsReqIds.has(h.goodsDonationRequestId),
    );
    const myFoodHandoverIds = new Set(myFoodHandovers.map((h) => h.id));
    const myGoodsHandoverIds = new Set(myGoodsHandovers.map((h) => h.id));
    const receipts = myFoodHandovers.length + myGoodsHandovers.length;
    const distributions =
      state.foodDistributions.filter((d) => myFoodHandoverIds.has(d.foodHandoverConfirmationId))
        .length +
      state.goodsDistributions.filter((d) => myGoodsHandoverIds.has(d.goodsHandoverConfirmationId))
        .length;
    const moneyLogs = state.moneyDonations.filter(
      (m) => m.ngoOrganisationId === organisation.id,
    ).length;

    return [
      { label: tr('Food & Goods Requests', 'உணவு & பொருள் கோரிக்கைகள்'), value: myFoodReqs.length + myGoodsReqs.length },
      { label: tr('Published Needs', 'பதிவிட்ட தேவைகள்'), value: publishedNeeds },
      { label: tr('Handover Receipts', 'ஒப்படைப்பு ரசீதுகள்'), value: receipts },
      { label: tr('Beneficiary Distributions', 'பயனாளி விநியோகங்கள்'), value: distributions },
      { label: tr('Money Contributions Logged', 'பண உதவிப் பதிவுகள்'), value: moneyLogs },
    ];
  }, [organisation.id, organisation.organisationType, state, tr]);

  const acceptsMoney = Boolean(
    organisation.acceptsMoneyDonations ??
      (organisation.bankName || organisation.accountNumber || organisation.ifscCode || organisation.upiId),
  );

  const registrationDisplay = organisation.registrationNumber?.trim()
    ? organisation.registrationNumber
    : organisation.isIndividualOrganizer
      ? tr(
          'Individual Event Organiser (No company registration required)',
          'தனிநபர் நிகழ்வு ஏற்பாட்டாளர் (நிறுவன Registration தேவையில்லை)',
        )
      : tr('Not provided', 'வழங்கப்படவில்லை');

  const cardClass =
    'rounded-[10px] border border-[#E5E9E6] bg-white p-4 shadow-[0_1px_2px_rgba(24,35,41,0.03)] space-y-3';

  return (
    <div className="space-y-4">
      {/* Status & Capability Badges */}
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          status={organisation.verificationStatus}
          label={getVerificationStatusLabel(
            organisation.verificationStatus,
            organisation.isIndividualOrganizer,
            language,
          )}
        />
        <StatusBadge status={organisation.organisationStatus} />
        <span className="rounded-full border border-[#D8DFDA] bg-[#F7F8F6] px-2.5 py-0.5 text-xs font-semibold text-[#182329]">
          {organisation.isIndividualOrganizer
            ? tr('Event-Based Individual Organiser', 'தனிநபர் நிகழ்வு ஏற்பாட்டாளர்')
            : organisation.organisationType === 'NGO'
              ? tr('Charitable Trust / NGO', 'Charitable Trust / NGO')
              : tr('Donor / Resource Provider', 'Donor / Resource Provider')}
        </span>
        {organisation.organisationType === 'PROVIDER' && (
          <>
            {organisation.offersFood && (
              <span className="rounded-full border border-[#C6E6CC] bg-[#DFF2E3] px-2.5 py-0.5 text-xs font-medium text-[#176B3C]">
                {tr('Offers Food', 'உணவு வழங்குகிறது')}
              </span>
            )}
            {organisation.offersGoods && (
              <span className="rounded-full border border-[#F6DFB0] bg-[#FFF0D2] px-2.5 py-0.5 text-xs font-medium text-[#94600A]">
                {tr('Offers Goods', 'பொருட்கள் வழங்குகிறது')}
              </span>
            )}
            {organisation.providerClassification && (
              <span className="rounded-full bg-[#F1F5F3] px-2.5 py-0.5 text-xs font-medium text-[#46524E]">
                {tr('Classification:', 'வகை:')} {organisation.providerClassification}
              </span>
            )}
          </>
        )}
        {organisation.organisationType === 'NGO' && (
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              acceptsMoney
                ? 'border-[#C6E6CC] bg-[#DFF2E3] text-[#176B3C]'
                : 'border-[#D8DFDA] bg-[#F7F8F6] text-[#5B6763]'
            }`}
          >
            {acceptsMoney
              ? tr('Money Donations Enabled', 'பண நன்கொடை இயக்கப்பட்டுள்ளது')
              : tr('Food & Goods Only (No Money Donations)', 'உணவு & பொருட்கள் மட்டும்')}
          </span>
        )}
      </div>

      {organisation.rejectionReason && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <strong>{tr('Rejection Reason:', 'நிராகரிப்பு காரணம்:')}</strong> {organisation.rejectionReason}
        </div>
      )}
      {organisation.statusNote && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <strong>{tr('Account Status Note:', 'கணக்கு Status குறிப்பு:')}</strong> {organisation.statusNote}
        </div>
      )}

      {/* 1. Registration & Account Information */}
      <div className={cardClass}>
        <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
          <Building2 className="h-4 w-4 text-[#126B43]" />
          <h3 className="text-sm font-semibold text-[#182329]">
            {tr('1. Registration & Account Details', '1. Registration & கணக்கு விவரங்கள்')}
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-[#64716D]">
              {organisation.organisationType === 'NGO'
                ? tr('Trust / NGO Name', 'Trust / NGO பெயர்')
                : tr('Organisation Name', 'நிறுவன பெயர்')}
            </p>
            <p className="font-semibold text-[#182329]">{organisation.name}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">
              {organisation.organisationType === 'NGO'
                ? tr('NGO / Trust Reg. / 12A / Darpan Number', 'NGO / Trust Reg. / 12A / Darpan எண்')
                : tr('Registration / CIN / UDYAM Number', 'Registration / CIN / UDYAM எண்')}
            </p>
            <p className="font-mono text-xs font-semibold text-[#182329] break-all">
              {registrationDisplay}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">
              {tr('Account Verification State', 'Verification நிலை')}
            </p>
            <p className="font-medium text-[#182329]">
              {getVerificationStatusLabel(
                organisation.verificationStatus,
                organisation.isIndividualOrganizer,
                language,
              )}{' '}
              • {organisation.organisationStatus}
            </p>
          </div>

          {ownerUser && (
            <>
              <div>
                <p className="text-xs text-[#64716D]">
                  {tr('Primary Account Holder', 'முதன்மை கணக்குப் பொறுப்பாளர்')}
                </p>
                <p className="font-medium text-[#182329]">{ownerUser.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-[#64716D]">Login Email</p>
                <p className="font-mono text-xs text-[#182329] break-all">{ownerUser.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#64716D]">Account Phone</p>
                <p className="font-medium text-[#182329]">{ownerUser.phone}</p>
              </div>
            </>
          )}

          <div>
            <p className="text-xs text-[#64716D]">{tr('Registered Date', 'பதிவு செய்த தேதி')}</p>
            <p className="font-medium text-[#182329]">{formatDateTime(organisation.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">{tr('Submitted for Review', 'ஆய்வுக்கு சமர்ப்பித்த தேதி')}</p>
            <p className="font-medium text-[#182329]">
              {formatDateTime(organisation.submittedForReviewAt)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">{tr('Verified / Last Reviewed', 'சரிபார்க்கப்பட்ட தேதி')}</p>
            <p className="font-medium text-[#182329]">
              {organisation.verifiedAt
                ? formatDateTime(organisation.verifiedAt)
                : tr('Not reviewed yet', 'இன்னும் ஆய்வு செய்யப்படவில்லை')}
            </p>
          </div>
        </div>

        {organisation.description && (
          <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3 text-xs text-[#46524E]">
            <p className="font-semibold text-[#182329]">
              {tr('Organisation Overview / Description', 'நிறுவன விவரம் / விளக்கம்')}
            </p>
            <p className="mt-1 whitespace-pre-line">{organisation.description}</p>
          </div>
        )}
      </div>

      {/* 2. Contact & Location Information */}
      <div className={cardClass}>
        <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
          <MapPin className="h-4 w-4 text-[#126B43]" />
          <h3 className="text-sm font-semibold text-[#182329]">
            {tr('2. Contact & Registered Address Details', '2. தொடர்பு & பதிவு செய்யப்பட்ட முகவரி')}
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-[#64716D]">{tr('Official Contact Person', 'தொடர்பு நபர்')}</p>
            <p className="font-medium text-[#182329] inline-flex items-center gap-1.5">
              <UserIcon className="h-3.5 w-3.5 text-[#7E8985]" />
              {organisation.contactPerson}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Official Contact Email</p>
            <p className="font-medium text-[#182329] break-all">{organisation.contactEmail}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Official Contact Phone</p>
            <p className="font-medium text-[#182329] inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#7E8985]" />
              {organisation.contactPhone}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">{tr('Tamil Nadu District', 'தமிழ்நாடு மாவட்டம்')}</p>
            <p className="font-semibold text-[#182329]">{organisation.city}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-[#64716D]">
              {organisation.isIndividualOrganizer
                ? tr('Event Venue / Address', 'நிகழ்வு நடைபெறும் முகவரி')
                : tr('Full Street & Area Address', 'முழுத் தெரு & பகுதி முகவரி')}
            </p>
            <p className="font-medium text-[#182329]">
              {organisation.address || '—'}
            </p>
          </div>
          {organisation.latitude != null && organisation.longitude != null && (
            <div className="sm:col-span-2 lg:col-span-3 space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#182329]">
                  {tr('Pinned Map Coordinates', 'Map-ல் குறிக்கப்பட்ட GPS இடம்')}
                </span>
                <span className="font-mono text-[11px] text-[#176B3C]">
                  {organisation.latitude.toFixed(5)}, {organisation.longitude.toFixed(5)}
                </span>
              </div>
              <DualPinRouteMap
                primaryPin={{
                  latitude: organisation.latitude,
                  longitude: organisation.longitude,
                  label: organisation.name,
                  color: organisation.organisationType === 'NGO' ? 'blue' : 'green',
                }}
                fallbackDistrict={organisation.city}
                heightClass="h-48"
              />
            </div>
          )}
        </div>
      </div>

      {/* 3. Event Organiser Details (if Event-Based Individual) */}
      {organisation.isIndividualOrganizer && (
        <div className={cardClass}>
          <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
            <Calendar className="h-4 w-4 text-[#126B43]" />
            <h3 className="text-sm font-semibold text-[#182329]">
              {tr('3. Event Organiser Details', '3. நிகழ்வு ஏற்பாட்டாளர் விவரங்கள்')}
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-[#64716D]">{tr('Event Name', 'நிகழ்வின் பெயர்')}</p>
              <p className="font-semibold text-[#182329]">{organisation.eventName || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">{tr('Event Date', 'நிகழ்வு தேதி')}</p>
              <p className="font-medium text-[#182329]">
                {organisation.eventDate ? formatDate(organisation.eventDate) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">{tr('Event Location', 'நிகழ்வு இடம்')}</p>
              <p className="font-medium text-[#182329]">
                {organisation.eventLocation || organisation.address || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">Organiser Email</p>
              <p className="font-medium text-[#182329] break-all">
                {organisation.eventOrganizerEmail || organisation.contactEmail}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">Organiser Mobile</p>
              <p className="font-medium text-[#182329]">
                {organisation.eventOrganizerPhone || organisation.contactPhone}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">{tr('Identity Declaration', 'அடையாள உறுதிமொழி')}</p>
              <p className="font-medium text-[#176B3C]">
                {organisation.identityDeclarationAccepted
                  ? tr('Confirmed by applicant', 'விண்ணப்பதாரர் உறுதி செய்தார்')
                  : tr('Pending', 'நிலுவையில்')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. Trust / NGO Donation & Payment Details */}
      {organisation.organisationType === 'NGO' && (
        <div className={cardClass}>
          <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
            <Landmark className="h-4 w-4 text-[#126B43]" />
            <h3 className="text-sm font-semibold text-[#182329]">
              {tr('Donation & Bank / UPI Payment Details', 'நன்கொடை & Bank / UPI பண விவரங்கள்')}
            </h3>
          </div>
          <TrustDonationDetailsCard organisation={organisation} compact={compact} />
        </div>
      )}

      {/* 5. Platform Activity Summary */}
      <div className={cardClass}>
        <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
          <Activity className="h-4 w-4 text-[#126B43]" />
          <h3 className="text-sm font-semibold text-[#182329]">
            {tr('Coordination & Activity Summary', 'ஒருங்கிணைப்பு & செயல்பாட்டுச் சுருக்கம்')}
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {activity.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-2.5 text-center"
            >
              <p className="text-lg font-bold text-[#126B43]">{item.value}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#46524E]">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Private Verification Documents */}
      <div className={cardClass}>
        <div className="flex items-center justify-between border-b border-[#F1F5F3] pb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#126B43]" />
            <h3 className="text-sm font-semibold text-[#182329]">
              {tr('Verification Documents', 'Verification ஆவணங்கள்')} ({documents.length})
            </h3>
          </div>
        </div>

        {!allowDocumentView ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>{tr('Privacy Rule Enforced:', 'தனியுரிமை விதி:')}</strong>{' '}
              {tr(
                'Manager / Owner accounts can review organisation verification status and audit trails, but cannot view or download private verification document files (restricted to owning organisation and Admin).',
                'Manager / Owner கணக்குகள் Status மற்றும் Audit பதிவுகளை மட்டும் பார்க்க முடியும்; தனிப்பட்ட Verification ஆவணங்களை நிறுவனம் மற்றும் Admin மட்டுமே பார்க்கலாம்.',
              )}
            </p>
          </div>
        ) : documents.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#D8DFDA] bg-[#F7F8F6] p-4 text-xs text-[#64716D]">
            <FileText className="h-4 w-4 shrink-0" />
            <span>{tr('No verification documents uploaded yet.', 'Verification ஆவணங்கள் இன்னும் upload செய்யப்படவில்லை.')}</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#E5E9E6] bg-[#F7F8F6]/70 p-3 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#182329]">{doc.originalFileName}</p>
                  <p className="text-[#64716D]">
                    {getDocumentTypeLabel(doc.documentType, language)}
                    {doc.customDocumentLabel ? ` (${doc.customDocumentLabel})` : ''} •{' '}
                    {formatFileSize(doc.fileSizeBytes)} • {tr('Uploaded', 'Upload தேதி')}{' '}
                    {formatDateTime(doc.submittedAt)}
                  </p>
                  {doc.reviewNote && (
                    <p className="text-[11px] text-[#46524E]">
                      <strong>{tr('Review Note:', 'ஆய்வு குறிப்பு:')}</strong> {doc.reviewNote}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={doc.reviewStatus} />
                  {onPreviewDocument && (
                    <button
                      type="button"
                      onClick={() => onPreviewDocument(doc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 font-medium text-[#182329] hover:bg-[#F7F8F6]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#126B43]" />
                      {tr('Preview & Download', 'பார்க்க & பதிவிறக்க')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
