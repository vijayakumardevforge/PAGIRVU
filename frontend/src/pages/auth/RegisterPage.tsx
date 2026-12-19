import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2, FileText, FileUp, ShieldCheck, Trash2, Upload, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TamilNaduDistrictSelect } from '../../components/common/TamilNaduDistrictSelect';
import { useDemoApp } from '../../context/DemoAppContext';
import {
  AddressCheckBanner,
  LocationPickerMap,
} from '../../components/maps/PagirvuMapComponents';
import {
  pagirvuApiService,
  PartialRegistrationUploadError,
} from '../../services/api/pagirvuApiService';
import {
  DocumentType,
  OrganisationType,
  ProviderClassification,
} from '../../types';
import { DOCUMENT_TYPE_LABELS } from '../../utils/format';
import {
  createSamplePdfFile,
  createSamplePngFile,
  MAX_UPLOAD_BYTES,
  readVerificationFileAsDataUrl,
  UploadedPreviewFile,
} from '../../utils/qrUpload';
import {
  EMPTY_TRUST_PAYMENT_VALUES,
  TrustPaymentFieldsSection,
  TrustPaymentFormValues,
} from '../../components/common/TrustPaymentFieldsSection';
import {
  REGEX_PATTERNS,
  scrollToFirstInvalidField,
  validateAddressOrLocation,
  validateEmailFormat,
  validateEventName,
  validateOrganisationName,
  validatePasswordStrength,
  validatePersonName,
  validatePhoneFormat,
  validateRegistrationNumber,
  validateTrustPaymentDetails,
} from '../../utils/validation';
import { getIstDateStr } from '../../utils/serverTime';

interface IdentityDocUploadSlotProps {
  label: string;
  required?: boolean;
  optionalNote?: string;
  file: UploadedPreviewFile | null;
  onSelect: (file: UploadedPreviewFile | null) => void;
  onError: (msg: string) => void;
}

const IdentityDocUploadSlot: React.FC<IdentityDocUploadSlotProps> = ({
  label,
  required = false,
  optionalNote,
  file,
  onSelect,
  onError,
}) => {
  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    onError('');
    try {
      const uploaded = await readVerificationFileAsDataUrl(picked);
      onSelect(uploaded);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload file.');
    }
  };

  return (
    <div className="rounded-lg border border-[#D8DFDA] bg-white p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#182329]">
            {label} {required && <span className="text-rose-700">*</span>}
          </p>
          {optionalNote && <p className="text-[11px] text-[#64716D]">{optionalNote}</p>}
        </div>
      </div>

      {file ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-2.5">
          <div className="flex items-center gap-3 min-w-0">
            {file.contentType.startsWith('image/') && file.dataUrl ? (
              <img
                src={file.dataUrl}
                alt={file.fileName}
                className="h-12 w-12 shrink-0 rounded border border-[#D8DFDA] bg-white object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#D8DFDA] bg-white text-[#126B43]">
                <FileText className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 text-xs">
              <p className="truncate font-semibold text-[#182329]">{file.fileName}</p>
              <p className="text-[11px] text-[#64716D]">
                {file.contentType === 'application/pdf' ? 'PDF Document' : 'Image Preview Ready'} •
                Pending Verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3 w-3" /> Remove
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-[#D8DFDA] bg-[#F7F8F6] px-3 py-2.5 text-xs text-[#46524E] hover:border-[#126B43]">
          <span className="inline-flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#126B43]" />
            Choose JPG, PNG, or PDF file...
          </span>
          <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium border border-[#D8DFDA]">
            Browse
          </span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            onChange={handleChange}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { runAsyncAction } = useDemoApp();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [organisationType, setOrganisationType] = useState<OrganisationType>('PROVIDER');
  const [orgName, setOrgName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chennai');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [addressAutoDetected, setAddressAutoDetected] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [fullName, setFullName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [offersFood, setOffersFood] = useState(true);
  const [offersGoods, setOffersGoods] = useState(false);
  const [providerClassification, setProviderClassification] =
    useState<ProviderClassification | ''>('REGULAR');

  // Event-Based individual organiser fields (only active when PROVIDER + EVENT_BASED)
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [aadhaarDoc, setAadhaarDoc] = useState<UploadedPreviewFile | null>(null);
  const [panDoc, setPanDoc] = useState<UploadedPreviewFile | null>(null);
  const [photoDoc, setPhotoDoc] = useState<UploadedPreviewFile | null>(null);
  const [identityDeclarationAccepted, setIdentityDeclarationAccepted] = useState(false);

  const isEventIndividual =
    organisationType === 'PROVIDER' && providerClassification === 'EVENT_BASED';

  const [docType, setDocType] = useState<DocumentType>('ORG_REGISTRATION');
  const [customDocLabel, setCustomDocLabel] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
    fileSizeBytes: number;
    rawFile?: File;
  } | null>(null);
  const [submitImmediately, setSubmitImmediately] = useState(true);
  const [acceptsMoneyDonations, setAcceptsMoneyDonations] = useState(false);
  const [trustPayment, setTrustPayment] = useState<TrustPaymentFormValues>(
    EMPTY_TRUST_PAYMENT_VALUES,
  );
  const [showStep1Errors, setShowStep1Errors] = useState(false);
  const [showStep2Errors, setShowStep2Errors] = useState(false);
  const [error, setError] = useState('');

  const showFieldErr = (err: string | null, val: string, attempted: boolean): string | null =>
    err && (attempted || val.trim().length > 0) ? err : null;
  const regErrCls = (hasErr: boolean) =>
    hasErr ? 'border-rose-500 bg-rose-50/40' : 'border-[#D8DFDA]';

  const availableDocTypes: DocumentType[] =
    organisationType === 'NGO'
      ? ['TRUST_NGO_REGISTRATION', 'ORG_REGISTRATION', 'OTHER']
      : offersFood
        ? ['ORG_REGISTRATION', 'FSSAI_LICENSE', 'OTHER']
        : ['ORG_REGISTRATION', 'OTHER'];

  useEffect(() => {
    if (!availableDocTypes.includes(docType)) {
      setDocType(availableDocTypes[0]);
    }
  }, [organisationType, offersFood, docType]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const allowed: ('application/pdf' | 'image/jpeg' | 'image/png')[] = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ];
    if (!allowed.includes(file.type as 'application/pdf' | 'image/jpeg' | 'image/png')) {
      setError('Only PDF, JPG, or PNG files are allowed (max 2 MB).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('File size must not exceed 2 MB.');
      return;
    }
    setSelectedFile({
      fileName: file.name,
      contentType: file.type as 'application/pdf' | 'image/jpeg' | 'image/png',
      fileSizeBytes: file.size,
      rawFile: file,
    });
  };

  const validateStep1 = () => {
    setError('');
    setShowStep1Errors(true);
    if (isEventIndividual) {
      const checks = [
        validatePersonName(fullName, 'Full Name'),
        validateEmailFormat(loginEmail, 'Email Address'),
        validatePhoneFormat(userPhone, 'Mobile Number'),
        validateEventName(eventName),
        !eventDate.trim()
          ? 'Event Date is required.'
          : eventDate.trim() < getIstDateStr()
            ? 'Event Date cannot be in the past.'
            : null,
        validateAddressOrLocation(eventLocation, 'Event Location'),
        !city.trim() ? 'Please select a Tamil Nadu District.' : null,
      ];
      const firstErr = checks.find(Boolean);
      if (firstErr) {
        setError(firstErr);
        scrollToFirstInvalidField();
        return false;
      }
      if (!offersFood && !offersGoods) {
        setError('Providers must enable at least Food or Goods donation capability.');
        return false;
      }
      return true;
    }

    const checks = [
      validateOrganisationName(orgName, organisationType === 'NGO'),
      validateRegistrationNumber(registrationNumber, organisationType === 'NGO'),
      validateAddressOrLocation(
        address,
        organisationType === 'NGO' ? 'Registered Trust / NGO Address' : 'Business / Kitchen Address',
      ),
      !city.trim() ? 'Please select a Tamil Nadu District.' : null,
    ];
    const firstErr = checks.find(Boolean);
    if (firstErr) {
      setError(firstErr);
      scrollToFirstInvalidField();
      return false;
    }
    if (organisationType === 'PROVIDER' && !offersFood && !offersGoods) {
      setError('Providers must enable at least Food or Goods donation capability.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    setError('');
    setShowStep2Errors(true);
    if (!isEventIndividual) {
      const contactChecks = [
        validatePersonName(fullName, 'Primary User Name'),
        validateEmailFormat(loginEmail, 'Login Email'),
        validatePhoneFormat(userPhone, 'User Phone'),
        validateEmailFormat(
          contactEmail,
          organisationType === 'NGO' ? 'Trust Official Email' : 'Business Contact Email',
        ),
        validatePhoneFormat(
          contactPhone,
          organisationType === 'NGO' ? 'Trust Official Phone' : 'Business Contact Phone',
        ),
      ];
      const firstContactErr = contactChecks.find(Boolean);
      if (firstContactErr) {
        setError(firstContactErr);
        scrollToFirstInvalidField();
        return false;
      }

      if (organisationType === 'NGO' && acceptsMoneyDonations) {
        const paymentErr = validateTrustPaymentDetails(trustPayment);
        if (paymentErr) {
          setError(paymentErr);
          scrollToFirstInvalidField();
          return false;
        }
      }
      if (submitImmediately && !selectedFile) {
        setError(
          'At least one supporting verification document is required to submit for Admin review (or uncheck submit immediately to save as PENDING draft).',
        );
        return false;
      }
      if (
        submitImmediately &&
        docType === 'OTHER' &&
        !REGEX_PATTERNS.customDocLabel.test(customDocLabel.trim())
      ) {
        setError('Enter a valid Custom Document Description (at least 4 characters with letters).');
        scrollToFirstInvalidField();
        return false;
      }
    } else {
      if (!identityDeclarationAccepted) {
        setError(
          'Please confirm the declaration that the submitted details and identity documents belong to you.',
        );
        return false;
      }
      if (submitImmediately && (!aadhaarDoc || !photoDoc)) {
        setError(
          'Please upload your Aadhaar Card and a recent photograph / profile photo to submit for identity verification.',
        );
        return false;
      }
    }
    const pwdErr = validatePasswordStrength(password, 'Account password');
    if (pwdErr) {
      setError(pwdErr);
      scrollToFirstInvalidField();
      return false;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      scrollToFirstInvalidField();
      return false;
    }
    return true;
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const docsToUpload: { documentType: DocumentType; customDocumentLabel?: string; file: File }[] = [];
    if (isEventIndividual) {
      if (aadhaarDoc) {
        docsToUpload.push({
          documentType: 'AADHAAR_CARD',
          file: aadhaarDoc.rawFile ?? createSamplePngFile(aadhaarDoc.fileName),
        });
      }
      if (panDoc) {
        docsToUpload.push({
          documentType: 'PAN_CARD',
          file: panDoc.rawFile ?? createSamplePngFile(panDoc.fileName),
        });
      }
      if (photoDoc) {
        docsToUpload.push({
          documentType: 'PROFILE_PHOTO',
          file: photoDoc.rawFile ?? createSamplePngFile(photoDoc.fileName),
        });
      }
    } else if (selectedFile) {
      docsToUpload.push({
        documentType: docType,
        customDocumentLabel: docType === 'OTHER' ? customDocLabel : undefined,
        file: selectedFile.rawFile ?? createSamplePdfFile(selectedFile.fileName),
      });
    }

    setSubmitting(true);
    let partialRedirectPath: string | null = null;
    const ok = await runAsyncAction(async () => {
      try {
        const result = await pagirvuApiService.registerOrganisation({
          organisationType,
          orgName: isEventIndividual ? `${fullName.trim()} — ${eventName.trim()}` : orgName,
          registrationNumber: isEventIndividual ? 'INDIVIDUAL-EVENT' : registrationNumber,
          address: isEventIndividual ? eventLocation : address,
          city,
          latitude,
          longitude,
          contactEmail: isEventIndividual ? loginEmail : contactEmail,
          contactPhone: isEventIndividual ? userPhone : contactPhone,
          contactPerson: fullName,
          fullName,
          loginEmail,
          userPhone,
          password,
          offersFood,
          offersGoods,
          providerClassification:
            organisationType === 'PROVIDER' ? providerClassification || 'GOODS_ONLY' : null,
          isEventIndividual,
          eventName: isEventIndividual ? eventName : undefined,
          eventDate: isEventIndividual ? eventDate : undefined,
          eventLocation: isEventIndividual ? eventLocation : undefined,
          submitForReview: submitImmediately,
          ...(organisationType === 'NGO'
            ? {
                acceptsMoneyDonations,
                ...(acceptsMoneyDonations
                  ? {
                      bankName: trustPayment.bankName,
                      branchName: trustPayment.branchName,
                      accountHolderName: trustPayment.accountHolderName,
                      accountNumber: trustPayment.accountNumber,
                      ifscCode: trustPayment.ifscCode,
                      upiId: trustPayment.upiId,
                      upiQrFile: trustPayment.upiQrFile,
                      officialDonationInstructions: trustPayment.officialDonationInstructions,
                    }
                  : {}),
              }
            : {}),
          documents: docsToUpload,
        });
        return result.message;
      } catch (err) {
        if (err instanceof PartialRegistrationUploadError) {
          partialRedirectPath = err.redirectPath;
        }
        throw err;
      }
    });
    setSubmitting(false);
    if (ok || partialRedirectPath) {
      setFullName('');
      setLoginEmail('');
      setUserPhone('');
      setContactEmail('');
      setContactPhone('');
      setPassword('');
      setConfirmPassword('');
      setOrgName('');
      setRegistrationNumber('');
      setAddress('');
      setLatitude(null);
      setLongitude(null);
      setAddressAutoDetected(false);
      navigate(
        partialRedirectPath ?? (organisationType === 'PROVIDER' ? '/provider' : '/ngo'),
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          Organisation Onboarding
        </span>
        <h1 className="mt-1 text-3xl font-bold text-navy-900">
          Register Your Organisation on Pagirvu
        </h1>
        <p className="mt-1 text-sm text-[#64716D]">
          Public registration supports Provider and Trust / NGO organisations only (1 organisation +
          1 primary user account). New registrations start in <strong>PENDING</strong> status.
        </p>
      </div>

      {/* Stepper */}
      <div className="mb-6 grid grid-cols-3 gap-2">
        {[
          { num: 1, label: '1. Organisation & Type' },
          { num: 2, label: '2. Primary User & Docs' },
          { num: 3, label: '3. Review & Submit' },
        ].map((item) => (
          <div
            key={item.num}
            className={`rounded-lg border px-3 py-2.5 text-center text-xs font-semibold ${
              step === item.num
                ? 'border-[#126B43] bg-[#126B43] text-white'
                : step > item.num
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-[#E5E9E6] bg-white text-[#64716D]'
            }`}
          >
            {item.label}
          </div>
        ))}
      </div>

      <form
        onSubmit={handleFinalSubmit}
        autoComplete="off"
        className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] sm:p-8"
      >
        {error && (
          <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        {step === 1 && (
          <div key="register-step-1" className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#64716D]">
                Select Organisation Type *
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setOrganisationType('PROVIDER');
                    setDocType('ORG_REGISTRATION');
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left ${
                    organisationType === 'PROVIDER'
                      ? 'border-[#126B43] bg-forest-50/70 ring-1 ring-forest-900'
                      : 'border-[#E5E9E6] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <Building2 className="mt-0.5 h-5 w-5 text-forest-800" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Donor / Provider</p>
                    <p className="mt-0.5 text-xs text-[#64716D]">
                      Companies, cafeterias, hotels, caterers, or corporate goods donors.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOrganisationType('NGO');
                    setDocType('TRUST_NGO_REGISTRATION');
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left ${
                    organisationType === 'NGO'
                      ? 'border-[#126B43] bg-forest-50/70 ring-1 ring-forest-900'
                      : 'border-[#E5E9E6] hover:bg-[#F7F8F6]'
                  }`}
                >
                  <Users className="mt-0.5 h-5 w-5 text-forest-800" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Trust / NGO</p>
                    <p className="mt-0.5 text-xs text-[#64716D]">
                      Charitable trusts and non-governmental organisations publishing needs.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {organisationType === 'PROVIDER' && (
              <div className="space-y-4 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    Donation Capabilities (Select one or both) *
                  </label>
                  <div className="mt-2 flex flex-wrap gap-4">
                    <label className="inline-flex items-center gap-2 text-sm text-[#46524E]">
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
                        className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                      />
                      Offers Prepared Food (Surplus / Planned)
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-[#46524E]">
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
                        className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                      />
                      Offers Essential Goods &amp; Gifts
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    Provider Classification (Optional for goods-only providers)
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
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm sm:max-w-xs"
                  >
                    <option value="">Not applicable (Goods-only)</option>
                    <option value="REGULAR">Regular (Cafeteria / Hotel / Kitchen)</option>
                    <option value="EVENT_BASED">Event-Based (Caterer / Venue)</option>
                    <option value="BOTH">Both Regular &amp; Event-Based</option>
                  </select>
                </div>
              </div>
            )}

            {isEventIndividual ? (
              <div className="space-y-4 rounded-xl border border-[#C6E6CC] bg-[#F2FAF5]/60 p-4 sm:p-5">
                <div className="border-b border-[#DCE7DE] pb-2.5">
                  <h2 className="text-sm font-semibold text-navy-900">
                    Event Organiser Details
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64716D]">
                    Individual wedding, birthday, and family-function organisers register directly
                    without company/organisation registration numbers.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {(() => {
                    const fnErr = showFieldErr(
                      validatePersonName(fullName, 'Full Name'),
                      fullName,
                      showStep1Errors,
                    );
                    const emErr = showFieldErr(
                      validateEmailFormat(loginEmail, 'Email Address'),
                      loginEmail,
                      showStep1Errors,
                    );
                    const phErr = showFieldErr(
                      validatePhoneFormat(userPhone, 'Mobile Number'),
                      userPhone,
                      showStep1Errors,
                    );
                    return (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-[#46524E]">
                            Full Name *
                          </label>
                          <input
                            id="reg-event-fullname"
                            name="regEventFullName"
                            type="text"
                            autoComplete="off"
                            aria-invalid={Boolean(fnErr)}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(Boolean(fnErr))}`}
                            placeholder="Your full name"
                          />
                          {fnErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{fnErr}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#46524E]">
                            Email Address *
                          </label>
                          <input
                            id="reg-event-email"
                            name="regEventEmail"
                            type="email"
                            autoComplete="off"
                            aria-invalid={Boolean(emErr)}
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(Boolean(emErr))}`}
                            placeholder="you@example.com"
                          />
                          {emErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{emErr}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#46524E]">
                            Mobile Number *
                          </label>
                          <input
                            id="reg-event-phone"
                            name="regEventPhone"
                            type="tel"
                            autoComplete="off"
                            aria-invalid={Boolean(phErr)}
                            value={userPhone}
                            onChange={(e) => setUserPhone(e.target.value)}
                            className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(Boolean(phErr))}`}
                            placeholder="+91 98400 00000"
                          />
                          {phErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{phErr}</p>}
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      Event Name *
                    </label>
                    <input
                      type="text"
                      aria-invalid={Boolean(
                        showFieldErr(validateEventName(eventName), eventName, showStep1Errors),
                      )}
                      value={eventName}
                      onChange={(e) => setEventName(e.target.value)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(
                        Boolean(
                          showFieldErr(validateEventName(eventName), eventName, showStep1Errors),
                        ),
                      )}`}
                      placeholder="e.g. Wedding, Birthday Party, Family Function, Corporate Event"
                    />
                    {showFieldErr(validateEventName(eventName), eventName, showStep1Errors) && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        {showFieldErr(validateEventName(eventName), eventName, showStep1Errors)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      Event Date *
                    </label>
                    <input
                      type="date"
                      min={getIstDateStr()}
                      aria-invalid={showStep1Errors && (!eventDate.trim() || eventDate.trim() < getIstDateStr())}
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(
                        showStep1Errors && (!eventDate.trim() || eventDate.trim() < getIstDateStr()),
                      )}`}
                    />
                    {showStep1Errors && !eventDate.trim() && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        Event Date is required.
                      </p>
                    )}
                    {showStep1Errors && eventDate.trim() && eventDate.trim() < getIstDateStr() && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        Event Date cannot be in the past.
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#46524E]">
                      Event Location *
                    </label>
                    <input
                      type="text"
                      aria-invalid={Boolean(
                        showFieldErr(
                          validateAddressOrLocation(eventLocation, 'Event Location'),
                          eventLocation,
                          showStep1Errors,
                        ),
                      )}
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(
                        Boolean(
                          showFieldErr(
                            validateAddressOrLocation(eventLocation, 'Event Location'),
                            eventLocation,
                            showStep1Errors,
                          ),
                        ),
                      )}`}
                      placeholder="Hall / venue name, street, landmark"
                    />
                    {showFieldErr(
                      validateAddressOrLocation(eventLocation, 'Event Location'),
                      eventLocation,
                      showStep1Errors,
                    ) && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        {showFieldErr(
                          validateAddressOrLocation(eventLocation, 'Event Location'),
                          eventLocation,
                          showStep1Errors,
                        )}
                      </p>
                    )}
                    <AddressCheckBanner visible={addressAutoDetected} detectedDistrict={city} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      Tamil Nadu District *
                    </label>
                    <TamilNaduDistrictSelect
                      value={city}
                      onChange={setCity}
                      className="mt-1"
                    />
                  </div>
                </div>

                <LocationPickerMap
                  district={city}
                  latitude={latitude}
                  longitude={longitude}
                  onChange={(nextLat, nextLon) => {
                    setLatitude(nextLat);
                    setLongitude(nextLon);
                    if (nextLat == null || nextLon == null) {
                      setAddressAutoDetected(false);
                    }
                  }}
                  currentAddress={eventLocation}
                  onAddressDetected={(addr) => {
                    setEventLocation(addr);
                    setAddressAutoDetected(true);
                  }}
                  onDistrictDetected={(detectedDist) => setCity(detectedDist)}
                  title="Pin Event Venue on Map (Optional)"
                  subtitle='Click "Use Current Location" or drop a pin at the wedding hall / event venue to detect District & exact coordinates.'
                  pinLabel="Event Venue Pin"
                  heightClass="h-56"
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {organisationType === 'NGO'
                        ? 'Trust / NGO Name *'
                        : 'Organisation / Business Name *'}
                    </label>
                    <input
                      id="reg-org-name"
                      name="regOrgName"
                      type="text"
                      autoComplete="off"
                      aria-invalid={Boolean(
                        (showStep1Errors || orgName.trim()) &&
                          validateOrganisationName(orgName, organisationType === 'NGO'),
                      )}
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:border-forest-700 focus:outline-none ${
                        (showStep1Errors || orgName.trim()) &&
                        validateOrganisationName(orgName, organisationType === 'NGO')
                          ? 'border-rose-500 bg-rose-50/40'
                          : 'border-[#D8DFDA]'
                      }`}
                      placeholder={
                        organisationType === 'NGO'
                          ? 'e.g., Annai Charitable Trust'
                          : 'e.g., Sri Annapoorna Caterers'
                      }
                    />
                    <p
                      className={`mt-1 text-[11px] ${
                        (showStep1Errors || orgName.trim()) &&
                        validateOrganisationName(orgName, organisationType === 'NGO')
                          ? 'text-rose-700 font-medium'
                          : 'text-[#64716D]'
                      }`}
                    >
                      {(showStep1Errors || orgName.trim()) &&
                      validateOrganisationName(orgName, organisationType === 'NGO')
                        ? validateOrganisationName(orgName, organisationType === 'NGO')
                        : 'Minimum 5 characters (letters required).'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {organisationType === 'NGO'
                        ? 'Trust Deed / Society / NGO Darpan Number *'
                        : 'Company / Udyam / FSSAI Registration Number *'}
                    </label>
                    <input
                      id="reg-registration-number"
                      name="regRegistrationNumber"
                      type="text"
                      autoComplete="off"
                      aria-invalid={Boolean(
                        (showStep1Errors || registrationNumber.trim()) &&
                          validateRegistrationNumber(
                            registrationNumber,
                            organisationType === 'NGO',
                          ),
                      )}
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                      className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:border-forest-700 focus:outline-none ${
                        (showStep1Errors || registrationNumber.trim()) &&
                        validateRegistrationNumber(registrationNumber, organisationType === 'NGO')
                          ? 'border-rose-500 bg-rose-50/40'
                          : 'border-[#D8DFDA]'
                      }`}
                      placeholder={
                        organisationType === 'NGO'
                          ? 'e.g., TN/2021/0045218'
                          : 'e.g., UDYAM-TN-02-001122'
                      }
                    />
                    <p
                      className={`mt-1 text-[11px] ${
                        (showStep1Errors || registrationNumber.trim()) &&
                        validateRegistrationNumber(registrationNumber, organisationType === 'NGO')
                          ? 'text-rose-700 font-medium'
                          : 'text-[#64716D]'
                      }`}
                    >
                      {(showStep1Errors || registrationNumber.trim()) &&
                      validateRegistrationNumber(registrationNumber, organisationType === 'NGO')
                        ? validateRegistrationNumber(registrationNumber, organisationType === 'NGO')
                        : organisationType === 'NGO'
                          ? 'Format: 6–40 chars with at least 4 digits (e.g., TN/2021/0045218).'
                          : 'Format: 6–40 chars with at least 4 digits (e.g., UDYAM-TN-02-001122).'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#46524E]">
                      {organisationType === 'NGO'
                        ? 'Registered Trust / NGO Address *'
                        : 'Business / Kitchen Address *'}
                    </label>
                    <input
                      id="reg-org-address"
                      name="regOrgAddress"
                      type="text"
                      autoComplete="off"
                      aria-invalid={Boolean(
                        (showStep1Errors || address.trim()) &&
                          validateAddressOrLocation(address, 'Address'),
                      )}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:border-forest-700 focus:outline-none ${
                        (showStep1Errors || address.trim()) &&
                        validateAddressOrLocation(address, 'Address')
                          ? 'border-rose-500 bg-rose-50/40'
                          : 'border-[#D8DFDA]'
                      }`}
                      placeholder="No. 15, GST Road, Tambaram, Chennai 600045"
                    />
                    <p
                      className={`mt-1 text-[11px] ${
                        (showStep1Errors || address.trim()) &&
                        validateAddressOrLocation(address, 'Address')
                          ? 'text-rose-700 font-medium'
                          : 'text-[#64716D]'
                      }`}
                    >
                      {(showStep1Errors || address.trim()) &&
                      validateAddressOrLocation(address, 'Address')
                        ? validateAddressOrLocation(address, 'Address')
                        : 'Enter complete street, area, and PIN code (min 10 characters).'}
                    </p>
                    <AddressCheckBanner visible={addressAutoDetected} detectedDistrict={city} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      Tamil Nadu District *
                    </label>
                    <TamilNaduDistrictSelect
                      value={city}
                      onChange={setCity}
                      className="mt-1"
                    />
                  </div>
                </div>

                <LocationPickerMap
                  district={city}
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
                  onDistrictDetected={(detectedDist) => setCity(detectedDist)}
                  title={
                    organisationType === 'NGO'
                      ? 'Pin Trust / NGO Location on Map (Optional)'
                      : 'Pin Business / Kitchen Location on Map (Optional)'
                  }
                  subtitle='Click "Use Current Location" or drop a pin to auto-select your Tamil Nadu District and get accurate food distance matching.'
                  pinLabel={organisationType === 'NGO' ? 'Trust / NGO Pin' : 'Provider Pin'}
                  heightClass="h-56"
                />
              </>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => validateStep1() && setStep(2)}
                className="rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
              >
                Continue to User &amp; Documents →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div key="register-step-2" className="space-y-5">
            {isEventIndividual ? (
              <>
                <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-4 py-3 text-xs text-[#46524E]">
                  Registering as <strong className="text-navy-900">{fullName}</strong> ({loginEmail} •{' '}
                  {userPhone}) for <strong className="text-navy-900">{eventName}</strong> in{' '}
                  <strong className="text-navy-900">{city}</strong>.
                </div>

                <div className="space-y-4 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E5E9E6] pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-navy-900">
                        Identity Verification Documents
                      </h3>
                      <p className="mt-0.5 text-xs text-[#64716D]">
                        Accepted formats: <strong>JPG, PNG, PDF</strong> (max 2 MB each). Files are
                        stored privately for Admin review only and are never displayed publicly.
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-[#F6DFB0] bg-[#FFF0D2] px-2.5 py-0.5 text-[11px] font-semibold text-[#94600A]">
                      Status: Pending
                    </span>
                  </div>

                  <div className="rounded-lg border border-[#E5E9E6] bg-white px-3.5 py-2.5 text-[11px] text-[#46524E]">
                    Verification lifecycle:{' '}
                    <span className="font-semibold text-[#94600A]">Pending</span> →{' '}
                    <span className="font-semibold text-[#285D99]">Under Review</span> →{' '}
                    <span className="font-semibold text-[#176B3C]">Verified</span> /{' '}
                    <span className="font-semibold text-[#B83D35]">Rejected</span>. Uploading files
                    submits your details to an authorised Admin; it does not auto-verify your account.
                  </div>

                  <div className="space-y-3">
                    <IdentityDocUploadSlot
                      label="Aadhaar Card (Identity Verification)"
                      required={submitImmediately}
                      optionalNote="Private identity verification only — never exposed in public profiles."
                      file={aadhaarDoc}
                      onSelect={setAadhaarDoc}
                      onError={setError}
                    />
                    <IdentityDocUploadSlot
                      label="PAN Card"
                      optionalNote="Optional, unless legally required for a specific purpose."
                      file={panDoc}
                      onSelect={setPanDoc}
                      onError={setError}
                    />
                    <IdentityDocUploadSlot
                      label="Recent Photograph / Profile Photo"
                      required={submitImmediately}
                      optionalNote="Recent clear photograph of the event organiser."
                      file={photoDoc}
                      onSelect={setPhotoDoc}
                      onError={setError}
                    />
                  </div>

                  <label className="flex items-start gap-2.5 rounded-lg border border-[#E5E9E6] bg-white p-3 text-xs font-medium text-navy-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={identityDeclarationAccepted}
                      onChange={(e) => setIdentityDeclarationAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#D8DFDA] text-[#126B43]"
                    />
                    <span>
                      I confirm and declare that the submitted details and identity documents belong
                      to me (the person registering) and are genuine. *
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-900">
                    <input
                      type="checkbox"
                      checked={submitImmediately}
                      onChange={(e) => setSubmitImmediately(e.target.checked)}
                      className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                    />
                    Submit immediately to Admin verification queue
                  </label>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {(() => {
                    const pnErr = showFieldErr(
                      validatePersonName(fullName, 'Primary User Name'),
                      fullName,
                      showStep2Errors,
                    );
                    const leErr = showFieldErr(
                      validateEmailFormat(loginEmail, 'Login Email'),
                      loginEmail,
                      showStep2Errors,
                    );
                    const upErr = showFieldErr(
                      validatePhoneFormat(userPhone, 'User Phone'),
                      userPhone,
                      showStep2Errors,
                    );
                    return (
                      <>
                        <div>
                          <label htmlFor="reg-primary-name" className="block text-xs font-medium text-[#46524E]">
                            Primary User Name *
                          </label>
                          <input
                            id="reg-primary-name"
                            name="reg_primary_name"
                            type="text"
                            autoComplete="off"
                            aria-invalid={Boolean(pnErr)}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${regErrCls(Boolean(pnErr))}`}
                            placeholder="Full name"
                          />
                          {pnErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{pnErr}</p>}
                        </div>
                        <div>
                          <label htmlFor="reg-login-email" className="block text-xs font-medium text-[#46524E]">
                            Login Email *
                          </label>
                          <input
                            id="reg-login-email"
                            name="reg_login_email"
                            type="email"
                            autoComplete="off"
                            aria-invalid={Boolean(leErr)}
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${regErrCls(Boolean(leErr))}`}
                            placeholder="login@organisation.org"
                          />
                          {leErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{leErr}</p>}
                        </div>
                        <div>
                          <label htmlFor="reg-user-phone" className="block text-xs font-medium text-[#46524E]">
                            User Phone *
                          </label>
                          <input
                            id="reg-user-phone"
                            name="reg_user_phone"
                            type="tel"
                            autoComplete="off"
                            aria-invalid={Boolean(upErr)}
                            value={userPhone}
                            onChange={(e) => setUserPhone(e.target.value)}
                            className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${regErrCls(Boolean(upErr))}`}
                            placeholder="+91 98400 00000"
                          />
                          {upErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{upErr}</p>}
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {(() => {
                    const ceErr = showFieldErr(
                      validateEmailFormat(
                        contactEmail,
                        organisationType === 'NGO'
                          ? 'Trust Official Email'
                          : 'Business Contact Email',
                      ),
                      contactEmail,
                      showStep2Errors,
                    );
                    const cpErr = showFieldErr(
                      validatePhoneFormat(
                        contactPhone,
                        organisationType === 'NGO'
                          ? 'Trust Official Phone'
                          : 'Business Contact Phone',
                      ),
                      contactPhone,
                      showStep2Errors,
                    );
                    return (
                      <>
                        <div>
                          <label htmlFor="reg-org-contact-email" className="block text-xs font-medium text-[#46524E]">
                            {organisationType === 'NGO'
                              ? 'Trust Official Email *'
                              : 'Business Contact Email *'}
                          </label>
                          <input
                            id="reg-org-contact-email"
                            name="reg_org_contact_email"
                            type="email"
                            autoComplete="off"
                            aria-invalid={Boolean(ceErr)}
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${regErrCls(Boolean(ceErr))}`}
                            placeholder={
                              organisationType === 'NGO'
                                ? 'trust@annaicharitable.org'
                                : 'contact@caterers.in'
                            }
                          />
                          {ceErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{ceErr}</p>}
                        </div>
                        <div>
                          <label htmlFor="reg-org-contact-phone" className="block text-xs font-medium text-[#46524E]">
                            {organisationType === 'NGO'
                              ? 'Trust Official Phone *'
                              : 'Business Contact Phone *'}
                          </label>
                          <input
                            id="reg-org-contact-phone"
                            name="reg_org_contact_phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="off"
                            data-lpignore="true"
                            data-form-type="other"
                            aria-invalid={Boolean(cpErr)}
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm ${regErrCls(Boolean(cpErr))}`}
                            placeholder="+91 98400 00000"
                          />
                          {cpErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{cpErr}</p>}
                        </div>
                      </>
                    );
                  })()}
                </div>

                {organisationType === 'NGO' && (
                  <TrustPaymentFieldsSection
                    values={trustPayment}
                    onChange={setTrustPayment}
                    acceptsMoneyDonations={acceptsMoneyDonations}
                    onToggleAcceptsMoneyDonations={setAcceptsMoneyDonations}
                    required={acceptsMoneyDonations}
                    showErrors={showStep2Errors}
                  />
                )}

                {/* Verification Document Upload */}
                <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                      <FileUp className="h-4 w-4 text-forest-800" />
                      Supporting Verification Document (PDF / JPG / PNG, max 2 MB)
                      {submitImmediately ? ' *' : ''}
                    </div>
                  </div>
                  <p className="text-xs text-[#64716D]">
                    {organisationType === 'PROVIDER' && offersFood
                      ? 'FSSAI license options are shown because food donation capability is enabled.'
                      : 'Select an appropriate supporting document for your organisation type.'}
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#46524E]">
                        Document Type{submitImmediately ? ' *' : ''}
                      </label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value as DocumentType)}
                        className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                      >
                        {availableDocTypes.map((dt) => (
                          <option key={dt} value={dt}>
                            {DOCUMENT_TYPE_LABELS[dt]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#46524E]">
                        Choose File{submitImmediately ? ' *' : ''}
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        onChange={handleFileChange}
                        className="mt-1 block w-full text-xs text-[#64716D] file:mr-3 file:rounded-md file:border file:border-[#D8DFDA] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium"
                      />
                    </div>
                  </div>

                  {docType === 'OTHER' && (
                    <div>
                      <label className="block text-xs font-medium text-[#46524E]">
                        Custom Document Description{submitImmediately ? ' *' : ''}
                      </label>
                      <input
                        type="text"
                        value={customDocLabel}
                        onChange={(e) => setCustomDocLabel(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                        placeholder="e.g., Municipal Trade Permit"
                      />
                    </div>
                  )}

                  {selectedFile && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                      Attached: <strong>{selectedFile.fileName}</strong>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-navy-900">
                    <input
                      type="checkbox"
                      checked={submitImmediately}
                      onChange={(e) => setSubmitImmediately(e.target.checked)}
                      className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                    />
                    Submit immediately for Admin verification queue (requires at least 1 document)
                  </label>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E5E9E6] bg-white p-4">
              <div>
                <label htmlFor="reg-account-password" className="block text-xs font-medium text-[#46524E]">
                  Account Password (min 8 chars) *
                </label>
                <input
                  id="reg-account-password"
                  name="reg_new_password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="Create a secure password"
                />
              </div>
              <div>
                <label htmlFor="reg-confirm-password" className="block text-xs font-medium text-[#46524E]">
                  Confirm Password *
                </label>
                <input
                  id="reg-confirm-password"
                  name="reg_confirm_password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                  placeholder="Re-enter password"
                />
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-sm font-medium text-[#46524E] hover:bg-[#F7F8F6]"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => validateStep2() && setStep(3)}
                className="rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
              >
                Review &amp; Submit →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div key="register-step-3" className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-forest-900">
              <ShieldCheck className="h-5 w-5" />
              Review Organisation Application Before Submitting
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 text-sm sm:grid-cols-2">
              {isEventIndividual ? (
                <>
                  <div>
                    <p className="text-xs text-[#64716D]">Registration Category</p>
                    <p className="font-semibold text-navy-900">
                      Event-Based Individual Organiser
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">Full Name</p>
                    <p className="font-semibold text-navy-900">{fullName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">Email Address &amp; Mobile</p>
                    <p className="font-medium text-navy-900">
                      {loginEmail} • {userPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">Event Name &amp; Date</p>
                    <p className="font-medium text-navy-900">
                      {eventName} ({eventDate})
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">Event Location &amp; Tamil Nadu District</p>
                    <p className="font-medium text-navy-900">
                      {eventLocation} • {city}
                    </p>
                    {latitude != null && longitude != null && (
                      <p className="mt-0.5 text-[11px] font-mono text-[#176B3C]">
                        GPS Pin: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">
                      Private Identity Documents &amp; Initial Status
                    </p>
                    <p className="font-medium text-navy-900">
                      {[
                        aadhaarDoc ? `Aadhaar: ${aadhaarDoc.fileName}` : null,
                        panDoc ? `PAN: ${panDoc.fileName}` : null,
                        photoDoc ? `Photo: ${photoDoc.fileName}` : null,
                      ]
                        .filter(Boolean)
                        .join(' • ') || 'None uploaded yet'}{' '}
                      • Initial Status: <strong>Pending</strong>
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-xs text-[#64716D]">Organisation Type</p>
                    <p className="font-semibold text-navy-900">{organisationType}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">
                      {organisationType === 'NGO'
                        ? 'Trust / NGO Name'
                        : 'Organisation / Business Name'}
                    </p>
                    <p className="font-semibold text-navy-900">{orgName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">
                      {organisationType === 'NGO'
                        ? 'Trust / Darpan Registration Number'
                        : 'Business Registration Number'}
                    </p>
                    <p className="font-medium text-navy-900">{registrationNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">Primary User &amp; Login Email</p>
                    <p className="font-medium text-navy-900">
                      {fullName} ({loginEmail})
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">Address &amp; Tamil Nadu District</p>
                    <p className="font-medium text-navy-900">
                      {address}, {city}
                    </p>
                    {latitude != null && longitude != null && (
                      <p className="mt-0.5 text-[11px] font-mono text-[#176B3C]">
                        GPS Pin: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                      </p>
                    )}
                  </div>
                  {organisationType === 'NGO' && (
                    <div className="sm:col-span-2 rounded-lg border border-[#E5E9E6] bg-white p-3 text-xs space-y-1">
                      <p className="font-semibold text-navy-900">
                        Direct Money Donations:{' '}
                        <span className={acceptsMoneyDonations ? 'text-[#126B43]' : 'text-[#5B6763]'}>
                          {acceptsMoneyDonations ? 'Enabled' : 'Optional (Not Enabled)'}
                        </span>
                      </p>
                      {acceptsMoneyDonations ? (
                        <>
                          <p className="text-[#46524E]">
                            Bank: {trustPayment.bankName}, {trustPayment.branchName} • Account:{' '}
                            {trustPayment.accountHolderName} ({trustPayment.accountNumber}, IFSC:{' '}
                            {trustPayment.ifscCode})
                          </p>
                          <p className="text-[#46524E]">
                            UPI ID: <span className="font-mono">{trustPayment.upiId}</span> • UPI QR:{' '}
                            {trustPayment.upiQrCodeDataUrl
                              ? trustPayment.upiQrCodeFileName || 'Uploaded'
                              : 'Not uploaded'}
                          </p>
                        </>
                      ) : (
                        <p className="text-[#64716D]">
                          Coordinating Food &amp; Goods donations only. You can enable money
                          donations and add bank/UPI details later from Trust Profile Settings.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">Document &amp; Initial Status</p>
                    <p className="font-medium text-navy-900">
                      {selectedFile ? `${selectedFile.fileName} (${DOCUMENT_TYPE_LABELS[docType]})` : 'None yet (Draft)'} •{' '}
                      {submitImmediately
                        ? 'Will enter Admin Pending Queue immediately'
                        : 'Saved as PENDING Draft (not yet in Admin queue)'}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-sm font-medium text-[#46524E] hover:bg-[#F7F8F6]"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#126B43] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] disabled:opacity-60"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
