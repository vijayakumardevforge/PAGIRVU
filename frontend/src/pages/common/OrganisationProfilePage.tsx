import React, { useEffect, useState } from 'react';
import { Eye, FileUp, Lock, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { OrgStatusGateBanner } from '../../components/common/OrgStatusGateBanner';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  TrustPaymentFieldsSection,
  TrustPaymentFormValues,
} from '../../components/common/TrustPaymentFieldsSection';
import { DocumentPreviewModal } from '../../components/dialogs/DocumentPreviewModal';
import { ConfirmDialog } from '../../components/dialogs/Modal';
import {
  AddressCheckBanner,
  LocationPickerMap,
} from '../../components/maps/PagirvuMapComponents';
import { useDemoApp } from '../../context/DemoAppContext';
import { useToast } from '../../context/ToastContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { DocumentType, ProviderClassification, VerificationDocument } from '../../types';
import {
  DOCUMENT_TYPE_LABELS,
  formatDateTime,
  formatFileSize,
  getVerificationStatusLabel,
} from '../../utils/format';
import { readVerificationFileAsDataUrl } from '../../utils/qrUpload';
import {
  scrollToFirstInvalidField,
  validateAddressOrLocation,
  validateEmailFormat,
  validateOrganisationName,
  validatePasswordStrength,
  validatePersonName,
  validatePhoneFormat,
  validateRegistrationNumber,
  validateTrustPaymentDetails,
} from '../../utils/validation';

export const OrganisationProfilePage: React.FC = () => {
  const { currentUser, currentOrganisation, state, runAsyncAction } = useDemoApp();
  const { addToast } = useToast();
  const [previewDoc, setPreviewDoc] = useState<VerificationDocument | null>(null);
  const [confirmSensitiveSave, setConfirmSensitiveSave] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [name, setName] = useState(currentOrganisation?.name ?? '');
  const [registrationNumber, setRegistrationNumber] = useState(
    currentOrganisation?.registrationNumber ?? '',
  );
  const [address, setAddress] = useState(currentOrganisation?.address ?? '');
  const [city, setCity] = useState(currentOrganisation?.city ?? '');
  const [latitude, setLatitude] = useState<number | null>(currentOrganisation?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(currentOrganisation?.longitude ?? null);
  const [addressAutoDetected, setAddressAutoDetected] = useState(false);
  const [offersFood, setOffersFood] = useState(currentOrganisation?.offersFood ?? false);
  const [offersGoods, setOffersGoods] = useState(currentOrganisation?.offersGoods ?? false);
  const [providerClassification, setProviderClassification] = useState<
    ProviderClassification | ''
  >(
    currentOrganisation?.providerClassification === 'GOODS_ONLY'
      ? ''
      : (currentOrganisation?.providerClassification ?? ''),
  );

  const [contactEmail, setContactEmail] = useState(currentOrganisation?.contactEmail ?? '');
  const [contactPhone, setContactPhone] = useState(currentOrganisation?.contactPhone ?? '');
  const [contactPerson, setContactPerson] = useState(currentOrganisation?.contactPerson ?? '');
  const [acceptsMoneyDonations, setAcceptsMoneyDonations] = useState<boolean>(
    currentOrganisation?.acceptsMoneyDonations ?? false,
  );
  const [trustPayment, setTrustPayment] = useState<TrustPaymentFormValues>({
    bankName: currentOrganisation?.bankName ?? '',
    branchName: currentOrganisation?.branchName ?? '',
    accountHolderName: currentOrganisation?.accountHolderName ?? '',
    accountNumber: currentOrganisation?.accountNumber ?? '',
    ifscCode: currentOrganisation?.ifscCode ?? '',
    upiId: currentOrganisation?.upiId ?? '',
    upiQrCodeDataUrl: currentOrganisation?.upiQrCodeDataUrl ?? '',
    upiQrCodeFileName: currentOrganisation?.upiQrCodeFileName ?? '',
    officialDonationInstructions: currentOrganisation?.officialDonationInstructions ?? '',
  });

  useEffect(() => {
    if (!currentOrganisation) return;
    setName(currentOrganisation.name);
    setRegistrationNumber(currentOrganisation.registrationNumber);
    setAddress(currentOrganisation.address);
    setCity(currentOrganisation.city);
    setLatitude(currentOrganisation.latitude ?? null);
    setLongitude(currentOrganisation.longitude ?? null);
    setOffersFood(currentOrganisation.offersFood);
    setOffersGoods(currentOrganisation.offersGoods);
    setProviderClassification(
      currentOrganisation.providerClassification === 'GOODS_ONLY'
        ? ''
        : (currentOrganisation.providerClassification ?? ''),
    );
    setContactEmail(currentOrganisation.contactEmail);
    setContactPhone(currentOrganisation.contactPhone);
    setContactPerson(currentOrganisation.contactPerson);
    setAcceptsMoneyDonations(
      Boolean(
        currentOrganisation.acceptsMoneyDonations ??
          (currentOrganisation.bankName || currentOrganisation.upiId),
      ),
    );
    setTrustPayment({
      bankName: currentOrganisation.bankName ?? '',
      branchName: currentOrganisation.branchName ?? '',
      accountHolderName: currentOrganisation.accountHolderName ?? '',
      accountNumber: currentOrganisation.accountNumber ?? '',
      ifscCode: currentOrganisation.ifscCode ?? '',
      upiId: currentOrganisation.upiId ?? '',
      upiQrCodeDataUrl: currentOrganisation.upiQrCodeDataUrl ?? '',
      upiQrCodeFileName: currentOrganisation.upiQrCodeFileName ?? '',
      officialDonationInstructions: currentOrganisation.officialDonationInstructions ?? '',
    });
    setDocType(
      currentOrganisation.organisationType === 'NGO'
        ? 'TRUST_NGO_REGISTRATION'
        : currentOrganisation.isIndividualOrganizer
          ? 'AADHAAR_CARD'
          : 'ORG_REGISTRATION',
    );
  }, [
    currentOrganisation?.id,
    currentOrganisation?.updatedAt,
    currentOrganisation?.verificationStatus,
    currentOrganisation?.acceptsMoneyDonations,
  ]);

  const [docType, setDocType] = useState<DocumentType>(
    currentOrganisation?.organisationType === 'NGO'
      ? 'TRUST_NGO_REGISTRATION'
      : currentOrganisation?.isIndividualOrganizer
        ? 'AADHAAR_CARD'
        : 'ORG_REGISTRATION',
  );
  const [customDocLabel, setCustomDocLabel] = useState('');
  const [replaceDocId, setReplaceDocId] = useState('');
  const [uploadError, setUploadError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');

  if (!currentUser || !currentOrganisation) return null;

  const isSuspendedOrInactive = currentOrganisation.organisationStatus !== 'ACTIVE';
  const orgDocs = state.verificationDocuments.filter(
    (d) => d.organisationId === currentOrganisation.id,
  );
  const activeDocs = orgDocs.filter(
    (d) => d.reviewStatus !== 'SUPERSEDED' && d.reviewStatus !== 'REJECTED',
  );

  const effectiveClassification: ProviderClassification | null =
    currentOrganisation.organisationType === 'PROVIDER'
      ? providerClassification || 'GOODS_ONLY'
      : null;

  const sensitiveChanged =
    currentOrganisation.name !== name.trim() ||
    currentOrganisation.registrationNumber !== registrationNumber.trim() ||
    currentOrganisation.address !== address.trim() ||
    currentOrganisation.offersFood !== offersFood ||
    currentOrganisation.offersGoods !== offersGoods ||
    currentOrganisation.providerClassification !== effectiveClassification;

  const hadSavedCoords =
    currentOrganisation.latitude != null && currentOrganisation.longitude != null;

  const performSave = () => {
    setSubmitAttempted(false);
    const shouldClearCoords = hadSavedCoords && (latitude == null || longitude == null);
    void runAsyncAction(() =>
      pagirvuApiService.updateOrganisationProfile(currentOrganisation.organisationType, {
        name,
        registrationNumber,
        address,
        city,
        latitude,
        longitude,
        clearCoordinates: shouldClearCoords,
        offersFood,
        offersGoods,
        providerClassification: effectiveClassification,
        contactEmail,
        contactPhone,
        contactPerson,
        expectReverification: currentOrganisation.verificationStatus === 'APPROVED' && sensitiveChanged,
        ...(currentOrganisation.organisationType === 'NGO'
          ? { acceptsMoneyDonations, ...(acceptsMoneyDonations ? trustPayment : {}) }
          : {}),
      }),
    );
  };

  const fieldErrors = {
    name: validateOrganisationName(name, currentOrganisation.organisationType === 'NGO'),
    registrationNumber: !currentOrganisation.isIndividualOrganizer
      ? validateRegistrationNumber(
          registrationNumber,
          currentOrganisation.organisationType === 'NGO',
        )
      : null,
    address: validateAddressOrLocation(
      address,
      currentOrganisation.isIndividualOrganizer ? 'Event Location' : 'Address',
    ),
    contactPerson: validatePersonName(contactPerson, 'Contact Person'),
    contactEmail: validateEmailFormat(contactEmail, 'Contact Email'),
    contactPhone: validatePhoneFormat(contactPhone, 'Contact Phone'),
  };

  const getFieldErr = (key: keyof typeof fieldErrors, val: string): string | null => {
    const err = fieldErrors[key];
    if (!err) return null;
    return submitAttempted || val.trim().length > 0 ? err : null;
  };

  const errBorderCls = (hasErr: boolean) =>
    hasErr ? '!border-rose-500 !bg-rose-50/40 focus:!border-rose-600 focus:!ring-rose-500/20' : '';

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    const checks = [
      fieldErrors.name,
      fieldErrors.registrationNumber,
      fieldErrors.address,
      fieldErrors.contactPerson,
      fieldErrors.contactEmail,
      fieldErrors.contactPhone,
      currentOrganisation.organisationType === 'NGO' && acceptsMoneyDonations
        ? validateTrustPaymentDetails(trustPayment)
        : null,
    ];
    const firstError = checks.find(Boolean);
    if (firstError) {
      scrollToFirstInvalidField();
      addToast({
        type: 'error',
        title: 'Please fix highlighted field',
        description: firstError,
      });
      return;
    }
    if (currentOrganisation.organisationType === 'PROVIDER' && !offersFood && !offersGoods) {
      addToast({
        type: 'error',
        title: 'Capability Required',
        description: 'Select at least one donation capability (Offers Food or Offers Goods).',
      });
      return;
    }
    if (
      currentOrganisation.organisationType === 'PROVIDER' &&
      effectiveClassification === 'GOODS_ONLY' &&
      offersFood
    ) {
      addToast({
        type: 'error',
        title: 'Classification Mismatch',
        description:
          'Select REGULAR, EVENT_BASED, or BOTH classification when Offers Food is enabled.',
      });
      return;
    }
    if (currentOrganisation.verificationStatus === 'APPROVED' && sensitiveChanged) {
      setConfirmSensitiveSave(true);
    } else {
      performSave();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await readVerificationFileAsDataUrl(file);
      await runAsyncAction(() =>
        pagirvuApiService.uploadDocument(
          currentOrganisation.organisationType,
          docType,
          uploaded.rawFile ?? file,
          docType === 'OTHER' ? customDocLabel : undefined,
          replaceDocId || undefined,
          true,
        ),
      );
      setReplaceDocId('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload file.');
    }
  };

  const handleSubmitForReview = () => {
    void runAsyncAction(() =>
      pagirvuApiService.submitForReview(currentOrganisation.organisationType),
    );
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pwdErr = validatePasswordStrength(newPassword, 'New password');
    if (pwdErr) {
      addToast({
        type: 'error',
        title: 'Invalid Password',
        description: pwdErr,
      });
      return;
    }
    const ok = await runAsyncAction(() =>
      pagirvuApiService.changePassword(currentPassword, newPassword),
    );
    if (ok) {
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  const availableDocTypes: DocumentType[] =
    currentOrganisation.organisationType === 'NGO'
      ? ['TRUST_NGO_REGISTRATION', 'ORG_REGISTRATION', 'OTHER']
      : currentOrganisation.isIndividualOrganizer
        ? ['AADHAAR_CARD', 'PAN_CARD', 'PROFILE_PHOTO', 'OTHER']
        : offersFood
          ? ['ORG_REGISTRATION', 'FSSAI_LICENSE', 'OTHER']
          : ['ORG_REGISTRATION', 'OTHER'];

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          currentOrganisation.isIndividualOrganizer
            ? 'Event Organiser Profile & Identity Verification'
            : 'Organisation Profile & Verification'
        }
        description="Ordinary contact updates retain APPROVED status; sensitive legal/address/capability or document changes trigger PENDING re-verification."
        badge={
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              status={currentOrganisation.verificationStatus}
              label={getVerificationStatusLabel(
                currentOrganisation.verificationStatus,
                currentOrganisation.isIndividualOrganizer,
              )}
            />
            <StatusBadge status={currentOrganisation.organisationStatus} />
            {currentOrganisation.organisationType === 'NGO' && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  acceptsMoneyDonations
                    ? 'border-[#C6E6CC] bg-[#DFF2E3] text-[#176B3C]'
                    : 'border-[#D8DFDA] bg-[#F7F8F6] text-[#5B6763]'
                }`}
              >
                {acceptsMoneyDonations ? 'Accepting Money Donations' : 'Not Accepting Money Donations'}
              </span>
            )}
          </div>
        }
        actions={
          !isSuspendedOrInactive &&
          (currentOrganisation.verificationStatus === 'REJECTED' ||
            (currentOrganisation.verificationStatus === 'PENDING' &&
              !currentOrganisation.submittedForReviewAt)) ? (
            <button
              type="button"
              onClick={handleSubmitForReview}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
            >
              <Send className="h-3.5 w-3.5" />
              {currentOrganisation.verificationStatus === 'REJECTED'
                ? 'Resubmit for Admin Review'
                : 'Submit for Admin Review'}
            </button>
          ) : undefined
        }
      />

      <OrgStatusGateBanner />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveSubmit}
          noValidate
          className="lg:col-span-7 space-y-5 rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)]"
        >
          <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
            <h2 className="text-[16px] font-semibold text-[#182329]">1. Organisation Information</h2>
            <span className="text-xs text-[#64716D]">
              Submitted: {formatDateTime(currentOrganisation.submittedForReviewAt)}
            </span>
          </div>

          <fieldset disabled={isSuspendedOrInactive} className="space-y-5 disabled:opacity-60">
            <div className="rounded-lg border border-[#F6DFB0] bg-[#FFF0D2]/70 p-3 text-xs text-[#6F4604]">
              <strong>Sensitive Fields (Trigger Admin Re-Verification if Approved):</strong> Legal
              Name, Registration Number, Address, Provider Capabilities / Classification.
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#182329]">
                  {currentOrganisation.isIndividualOrganizer
                    ? 'Event / Organiser Title *'
                    : 'Legal Organisation Name *'}
                </label>
                <input
                  type="text"
                  required
                  aria-invalid={Boolean(getFieldErr('name', name))}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`pg-input mt-1 ${errBorderCls(Boolean(getFieldErr('name', name)))}`}
                />
                {getFieldErr('name', name) && (
                  <p className="mt-1 text-[11px] font-medium text-rose-700">
                    {getFieldErr('name', name)}
                  </p>
                )}
              </div>
              {!currentOrganisation.isIndividualOrganizer ? (
                <div>
                  <label className="block text-xs font-medium text-[#182329]">
                    Registration Number *
                  </label>
                  <input
                    type="text"
                    required
                    aria-invalid={Boolean(getFieldErr('registrationNumber', registrationNumber))}
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    className={`pg-input mt-1 ${errBorderCls(Boolean(getFieldErr('registrationNumber', registrationNumber)))}`}
                  />
                  {getFieldErr('registrationNumber', registrationNumber) && (
                    <p className="mt-1 text-[11px] font-medium text-rose-700">
                      {getFieldErr('registrationNumber', registrationNumber)}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#182329]">
                    Event Name &amp; Date
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${currentOrganisation.eventName ?? 'Event'}${
                      currentOrganisation.eventDate ? ` (${currentOrganisation.eventDate})` : ''
                    }`}
                    className="pg-input mt-1 bg-[#F7F8F6] text-[#64716D]"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#182329]">
                  {currentOrganisation.isIndividualOrganizer ? 'Event Location *' : 'Address *'}
                </label>
                <input
                  type="text"
                  required
                  aria-invalid={Boolean(getFieldErr('address', address))}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`pg-input mt-1 ${errBorderCls(Boolean(getFieldErr('address', address)))}`}
                />
                {getFieldErr('address', address) && (
                  <p className="mt-1 text-[11px] font-medium text-rose-700">
                    {getFieldErr('address', address)}
                  </p>
                )}
                <AddressCheckBanner visible={addressAutoDetected} />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#182329]">
                  Tamil Nadu District
                </label>
                <div className="relative mt-1">
                  <input
                    type="text"
                    readOnly
                    value={city}
                    className="pg-input cursor-not-allowed bg-[#F7F8F6] pr-8 text-[#64716D]"
                  />
                  <Lock className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-[#7E8985]" />
                </div>
                <p className="mt-1 text-[11px] text-[#64716D]">
                  Locked to your registered district.
                </p>
              </div>
            </div>

            <LocationPickerMap
              district={city}
              districtLocked
              latitude={latitude}
              longitude={longitude}
              onChange={(nextLat, nextLon) => {
                setLatitude(nextLat);
                setLongitude(nextLon);
                if (nextLat == null || nextLon == null) {
                  setAddressAutoDetected(false);
                }
              }}
              currentAddress={address}
              onAddressDetected={(addr) => {
                setAddress(addr);
                setAddressAutoDetected(true);
              }}
              title="Pinned Map Location (Optional)"
              subtitle="Update your exact GPS pin with 'Use Current Location' or drag the marker. Adjusting only the map pin keeps your verification status unchanged."
              pinLabel={currentOrganisation.name}
              heightClass="h-56"
            />

            {/* Section 2: Contact Information */}
            <div className="border-t border-[#E5E9E6] pt-4 space-y-4">
              <div>
                <h3 className="text-[14px] font-semibold text-[#182329]">
                  2. Contact Information
                </h3>
                <p className="text-[12px] text-[#64716D]">
                  Ordinary contact details — retains approved verification status and logs an audit entry.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#182329]">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    aria-invalid={Boolean(getFieldErr('contactPerson', contactPerson))}
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className={`pg-input mt-1 ${errBorderCls(Boolean(getFieldErr('contactPerson', contactPerson)))}`}
                  />
                  {getFieldErr('contactPerson', contactPerson) && (
                    <p className="mt-1 text-[11px] font-medium text-rose-700">
                      {getFieldErr('contactPerson', contactPerson)}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#182329]">
                    Contact Email *
                  </label>
                  <input
                    type="email"
                    required
                    aria-invalid={Boolean(getFieldErr('contactEmail', contactEmail))}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className={`pg-input mt-1 ${errBorderCls(Boolean(getFieldErr('contactEmail', contactEmail)))}`}
                  />
                  {getFieldErr('contactEmail', contactEmail) && (
                    <p className="mt-1 text-[11px] font-medium text-rose-700">
                      {getFieldErr('contactEmail', contactEmail)}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#182329]">
                    Contact Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    aria-invalid={Boolean(getFieldErr('contactPhone', contactPhone))}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className={`pg-input mt-1 ${errBorderCls(Boolean(getFieldErr('contactPhone', contactPhone)))}`}
                  />
                  {getFieldErr('contactPhone', contactPhone) && (
                    <p className="mt-1 text-[11px] font-medium text-rose-700">
                      {getFieldErr('contactPhone', contactPhone)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 text-xs text-[#64716D]">
                <span className="flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#7E8985]" />
                  Login Email:{' '}
                  <strong className="font-mono text-[#182329]">{currentUser.email}</strong>
                </span>
              </div>
            </div>

            {currentOrganisation.organisationType === 'NGO' && (
              <TrustPaymentFieldsSection
                values={trustPayment}
                onChange={setTrustPayment}
                acceptsMoneyDonations={acceptsMoneyDonations}
                onToggleAcceptsMoneyDonations={setAcceptsMoneyDonations}
                required={acceptsMoneyDonations}
                showErrors={submitAttempted}
                title="3. Donation & Payment Details (Optional)"
                subtitle="Toggle on if your trust accepts direct external money donations, and update this status anytime."
              />
            )}

            {/* Section 3: Donation Capabilities */}
            {currentOrganisation.organisationType === 'PROVIDER' && (
              <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-semibold text-[#182329]">
                    3. Donation Capabilities
                  </label>
                  <div className="mt-2 flex flex-col gap-2 text-sm text-[#182329]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offersFood}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setOffersFood(checked);
                          if (checked && !providerClassification) {
                            setProviderClassification('REGULAR');
                          } else if (!checked && offersGoods) {
                            setProviderClassification('');
                          }
                        }}
                        className="h-4 w-4 rounded border-[#D8DFDA] text-[#126B43] focus:ring-[#126B43]"
                      />
                      Offers Food
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offersGoods}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setOffersGoods(checked);
                          if (!checked && !offersFood) {
                            setOffersFood(true);
                            if (!providerClassification) setProviderClassification('REGULAR');
                          }
                        }}
                        className="h-4 w-4 rounded border-[#D8DFDA] text-[#126B43] focus:ring-[#126B43]"
                      />
                      Offers Goods
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#182329]">
                    Provider Classification
                  </label>
                  <select
                    value={providerClassification}
                    onChange={(e) => {
                      const next = e.target.value as ProviderClassification | '';
                      setProviderClassification(next);
                      if (next === '') {
                        setOffersFood(false);
                        setOffersGoods(true);
                      }
                    }}
                    className="pg-select mt-1"
                  >
                    <option value="">Optional (Goods-only)</option>
                    <option value="REGULAR">REGULAR</option>
                    <option value="EVENT_BASED">EVENT_BASED</option>
                    <option value="BOTH">BOTH</option>
                  </select>
                </div>
              </div>
            )}

            <button type="submit" className="pg-btn-primary">
              Save Profile Changes
            </button>
          </fieldset>
        </form>

        {/* Right Column: Section 4 Documents + Section 5 Status & Account Security */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#182329]">
                4. Verification Documents ({activeDocs.length} active)
              </h2>
              <ShieldCheck className="h-5 w-5 text-[#126B43]" />
            </div>

            {!isSuspendedOrInactive && (
              <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#182329]">
                    <FileUp className="h-4 w-4 text-[#126B43]" />
                    Upload / Replace Document (PDF/JPG/PNG ≤ 2 MB)
                  </span>
                </div>

                {uploadError && (
                  <p className="text-xs font-medium text-[#B83D35]">{uploadError}</p>
                )}

                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  className="w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs text-[#182329]"
                >
                  {availableDocTypes.map((dt) => (
                    <option key={dt} value={dt}>
                      {DOCUMENT_TYPE_LABELS[dt]}
                    </option>
                  ))}
                </select>

                {docType === 'OTHER' && (
                  <input
                    type="text"
                    value={customDocLabel}
                    onChange={(e) => setCustomDocLabel(e.target.value)}
                    placeholder="Custom document description"
                    className="w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs text-[#182329]"
                  />
                )}

                {orgDocs.filter((d) => d.reviewStatus !== 'SUPERSEDED').length > 0 && (
                  <select
                    value={replaceDocId}
                    onChange={(e) => setReplaceDocId(e.target.value)}
                    className="w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs text-[#182329]"
                  >
                    <option value="">Add as new additional document</option>
                    {orgDocs
                      .filter((d) => d.reviewStatus !== 'SUPERSEDED')
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          Replace "{d.originalFileName}" (marks old as SUPERSEDED)
                        </option>
                      ))}
                  </select>
                )}

                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-[#64716D] file:mr-2 file:rounded-md file:border file:border-[#D8DFDA] file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#182329]"
                />
              </div>
            )}

            <div className="space-y-2.5">
              {orgDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-lg border border-[#E5E9E6] p-3 text-xs bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#182329]">{doc.originalFileName}</p>
                      <p className="text-[#64716D]">
                        {DOCUMENT_TYPE_LABELS[doc.documentType]} • {formatFileSize(doc.fileSizeBytes)}
                      </p>
                    </div>
                    <StatusBadge status={doc.reviewStatus} />
                  </div>
                  {doc.reviewNote && (
                    <p className="mt-1.5 text-[11px] text-[#46524E]">
                      Review Note: {doc.reviewNote}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-[#7E8985]">
                      {formatDateTime(doc.submittedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#126B43] hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {!isSuspendedOrInactive && (
              <button
                type="button"
                onClick={handleSubmitForReview}
                className="pg-btn-primary w-full text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Submit / Resubmit Application for Admin Review
              </button>
            )}
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h2 className="text-[16px] font-semibold text-[#182329]">
                5. Verification Status &amp; Account Security
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3.5 text-xs">
              <div>
                <div className="text-[#64716D]">Verification Status</div>
                <div className="mt-1">
                  <StatusBadge
                    status={currentOrganisation.verificationStatus}
                    label={getVerificationStatusLabel(
                      currentOrganisation.verificationStatus,
                      currentOrganisation.isIndividualOrganizer,
                    )}
                  />
                </div>
              </div>
              <div>
                <div className="text-[#64716D]">Account Status</div>
                <div className="mt-1">
                  <StatusBadge status={currentOrganisation.organisationStatus} />
                </div>
              </div>
              <div className="col-span-2 text-[11px] text-[#64716D]">
                Verified At: {formatDateTime(currentOrganisation.verifiedAt)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#182329]">Current Password</label>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="pg-input mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#182329]">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pg-input mt-1"
              />
            </div>
            <button type="submit" className="pg-btn-secondary text-xs">
              Update Password
            </button>
          </form>
        </div>
      </div>

      <DocumentPreviewModal
        document={previewDoc}
        organisationName={currentOrganisation.name}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmDialog
        open={confirmSensitiveSave}
        onClose={() => setConfirmSensitiveSave(false)}
        onConfirm={performSave}
        title="Trigger Admin Re-Verification?"
        message="You modified sensitive organisation details (name, registration number, address, or provider capabilities). Saving these changes resets your verification status to Pending and queues your organisation for Admin review."
        confirmLabel="Save & Trigger Re-Verification"
        tone="primary"
      />
    </div>
  );
};
