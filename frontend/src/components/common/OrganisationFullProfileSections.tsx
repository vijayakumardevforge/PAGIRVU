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
import { Organisation, VerificationDocument } from '../../types';
import {
  DOCUMENT_TYPE_LABELS,
  formatDate,
  formatDateTime,
  formatFileSize,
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
        { label: 'Food Donations Listed', value: foodOffers.length },
        { label: 'Goods Donations Listed', value: goodsOffers.length },
        { label: 'NGO Requests Received', value: incomingReqs },
        { label: 'Handovers Recorded', value: handovers },
        { label: 'Money Contributions Logged', value: moneyLogs },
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
      { label: 'Food & Goods Requests', value: myFoodReqs.length + myGoodsReqs.length },
      { label: 'Published Needs', value: publishedNeeds },
      { label: 'Handover Receipts', value: receipts },
      { label: 'Beneficiary Distributions', value: distributions },
      { label: 'Money Contributions Logged', value: moneyLogs },
    ];
  }, [organisation.id, organisation.organisationType, state]);

  const acceptsMoney = Boolean(
    organisation.acceptsMoneyDonations ??
      (organisation.bankName || organisation.accountNumber || organisation.ifscCode || organisation.upiId),
  );

  const registrationDisplay = organisation.registrationNumber?.trim()
    ? organisation.registrationNumber
    : organisation.isIndividualOrganizer
      ? 'Individual Event Organiser (No company registration required)'
      : 'Not provided';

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
          )}
        />
        <StatusBadge status={organisation.organisationStatus} />
        <span className="rounded-full border border-[#D8DFDA] bg-[#F7F8F6] px-2.5 py-0.5 text-xs font-semibold text-[#182329]">
          {organisation.isIndividualOrganizer
            ? 'Event-Based Individual Organiser'
            : organisation.organisationType === 'NGO'
              ? 'Charitable Trust / NGO'
              : 'Donor / Resource Provider'}
        </span>
        {organisation.organisationType === 'PROVIDER' && (
          <>
            {organisation.offersFood && (
              <span className="rounded-full border border-[#C6E6CC] bg-[#DFF2E3] px-2.5 py-0.5 text-xs font-medium text-[#176B3C]">
                Offers Food
              </span>
            )}
            {organisation.offersGoods && (
              <span className="rounded-full border border-[#F6DFB0] bg-[#FFF0D2] px-2.5 py-0.5 text-xs font-medium text-[#94600A]">
                Offers Goods
              </span>
            )}
            {organisation.providerClassification && (
              <span className="rounded-full bg-[#F1F5F3] px-2.5 py-0.5 text-xs font-medium text-[#46524E]">
                Classification: {organisation.providerClassification}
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
            {acceptsMoney ? 'Money Donations Enabled' : 'Food & Goods Only (No Money Donations)'}
          </span>
        )}
      </div>

      {organisation.rejectionReason && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <strong>Rejection Reason:</strong> {organisation.rejectionReason}
        </div>
      )}
      {organisation.statusNote && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <strong>Account Status Note:</strong> {organisation.statusNote}
        </div>
      )}

      {/* 1. Registration & Account Information */}
      <div className={cardClass}>
        <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
          <Building2 className="h-4 w-4 text-[#126B43]" />
          <h3 className="text-sm font-semibold text-[#182329]">
            1. Registration &amp; Account Details
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-[#64716D]">
              {organisation.organisationType === 'NGO' ? 'Trust / NGO Name' : 'Organisation Name'}
            </p>
            <p className="font-semibold text-[#182329]">{organisation.name}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">
              {organisation.organisationType === 'NGO'
                ? 'NGO / Trust Reg. / 12A / Darpan Number'
                : 'Registration / CIN / UDYAM Number'}
            </p>
            <p className="font-mono text-xs font-semibold text-[#182329] break-all">
              {registrationDisplay}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Account Verification State</p>
            <p className="font-medium text-[#182329]">
              {getVerificationStatusLabel(
                organisation.verificationStatus,
                organisation.isIndividualOrganizer,
              )}{' '}
              • {organisation.organisationStatus}
            </p>
          </div>

          {ownerUser && (
            <>
              <div>
                <p className="text-xs text-[#64716D]">Primary Account Holder</p>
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
            <p className="text-xs text-[#64716D]">Registered Date</p>
            <p className="font-medium text-[#182329]">{formatDateTime(organisation.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Submitted for Review</p>
            <p className="font-medium text-[#182329]">
              {formatDateTime(organisation.submittedForReviewAt)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Verified / Last Reviewed</p>
            <p className="font-medium text-[#182329]">
              {organisation.verifiedAt ? formatDateTime(organisation.verifiedAt) : 'Not reviewed yet'}
            </p>
          </div>
        </div>

        {organisation.description && (
          <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3 text-xs text-[#46524E]">
            <p className="font-semibold text-[#182329]">Organisation Overview / Description</p>
            <p className="mt-1 whitespace-pre-line">{organisation.description}</p>
          </div>
        )}
      </div>

      {/* 2. Contact & Location Information */}
      <div className={cardClass}>
        <div className="flex items-center gap-2 border-b border-[#F1F5F3] pb-2">
          <MapPin className="h-4 w-4 text-[#126B43]" />
          <h3 className="text-sm font-semibold text-[#182329]">
            2. Contact &amp; Registered Address Details
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-[#64716D]">Official Contact Person</p>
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
            <p className="text-xs text-[#64716D]">Tamil Nadu District</p>
            <p className="font-semibold text-[#182329]">{organisation.city}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-[#64716D]">
              {organisation.isIndividualOrganizer
                ? 'Event Venue / Address'
                : 'Full Street & Area Address'}
            </p>
            <p className="font-medium text-[#182329]">
              {organisation.address || '—'}
            </p>
          </div>
          {organisation.latitude != null && organisation.longitude != null && (
            <div className="sm:col-span-2 lg:col-span-3 space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#182329]">Pinned Map Coordinates</span>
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
              3. Event Organiser Details
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-[#64716D]">Event Name</p>
              <p className="font-semibold text-[#182329]">{organisation.eventName || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">Event Date</p>
              <p className="font-medium text-[#182329]">
                {organisation.eventDate ? formatDate(organisation.eventDate) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64716D]">Event Location</p>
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
              <p className="text-xs text-[#64716D]">Identity Declaration</p>
              <p className="font-medium text-[#176B3C]">
                {organisation.identityDeclarationAccepted ? 'Confirmed by applicant' : 'Pending'}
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
              Donation &amp; Bank / UPI Payment Details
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
            Coordination &amp; Activity Summary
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
              Verification Documents ({documents.length})
            </h3>
          </div>
        </div>

        {!allowDocumentView ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>Privacy Rule Enforced:</strong> Manager / Owner accounts can review
              organisation verification status and audit trails, but cannot view or download
              private verification document files (restricted to owning organisation and Admin).
            </p>
          </div>
        ) : documents.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#D8DFDA] bg-[#F7F8F6] p-4 text-xs text-[#64716D]">
            <FileText className="h-4 w-4 shrink-0" />
            <span>No verification documents uploaded yet.</span>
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
                    {DOCUMENT_TYPE_LABELS[doc.documentType]}
                    {doc.customDocumentLabel ? ` (${doc.customDocumentLabel})` : ''} •{' '}
                    {formatFileSize(doc.fileSizeBytes)} • Uploaded {formatDateTime(doc.submittedAt)}
                  </p>
                  {doc.reviewNote && (
                    <p className="text-[11px] text-[#46524E]">
                      <strong>Review Note:</strong> {doc.reviewNote}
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
                      Preview &amp; Download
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
