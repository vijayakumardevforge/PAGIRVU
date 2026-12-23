import React, { useEffect, useRef, useState } from 'react';
import { Building2, CheckCircle2, Eye, EyeOff, FileText, FileUp, KeyRound, Lock, Mail, ShieldCheck, Trash2, Upload, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { TamilNaduDistrictSelect } from '../../components/common/TamilNaduDistrictSelect';
import { useDemoApp } from '../../context/DemoAppContext';
import { trText, useLanguage } from '../../context/LanguageContext';
import {
  AddressCheckBanner,
  LocationPickerMap,
} from '../../components/maps/PagirvuMapComponents';
import {
  GoogleAuthResult,
  pagirvuApiService,
  PartialRegistrationUploadError,
} from '../../services/api/pagirvuApiService';
import {
  DocumentType,
  OrganisationType,
  ProviderClassification,
  UserRole,
} from '../../types';
import { getDocumentTypeLabel } from '../../utils/format';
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
  const { tr } = useLanguage();
  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    onError('');
    try {
      const uploaded = await readVerificationFileAsDataUrl(picked);
      onSelect(uploaded);
    } catch (err) {
      onError(err instanceof Error ? err.message : tr('Unable to upload file.', 'கோப்பை upload செய்ய முடியவில்லை.'));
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
                {file.contentType === 'application/pdf'
                  ? tr('PDF Document', 'PDF ஆவணம்')
                  : tr('Image Preview Ready', 'படம் தயார்')} •{' '}
                {tr('Pending Verification', 'Verification நிலுவையில்')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3 w-3" /> {tr('Remove', 'நீக்கு')}
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-[#D8DFDA] bg-[#F7F8F6] px-3 py-2.5 text-xs text-[#46524E] hover:border-[#126B43]">
          <span className="inline-flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#126B43]" />
            {tr('Choose JPG, PNG, or PDF file...', 'JPG, PNG அல்லது PDF கோப்பைத் தேர்வு செய்க...')}
          </span>
          <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium border border-[#D8DFDA]">
            {tr('Browse', 'தேர்வு செய்க')}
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
  const {
    runAsyncAction,
    refreshWorkspace,
    registrationDraft,
    setRegistrationDraft,
    clearRegistrationDraft,
  } = useDemoApp();
  const { tr, language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const initialGooglePrefill =
    (
      location.state as {
        googlePrefill?: { email: string; fullName: string; idToken: string };
      } | null
    )?.googlePrefill ?? null;

  const activeDraft =
    !initialGooglePrefill && registrationDraft && registrationDraft.step > 0
      ? registrationDraft
      : null;

  const draftCompletedRef = useRef(false);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(() =>
    initialGooglePrefill ? 1 : activeDraft?.step ?? 0,
  );
  const [organisationType, setOrganisationType] = useState<OrganisationType>(() =>
    activeDraft?.organisationType ??
    (new URLSearchParams(location.search).get('type') === 'NGO' ? 'NGO' : 'PROVIDER'),
  );
  const [googleAccount, setGoogleAccount] = useState<{
    email: string;
    fullName: string;
    idToken: string;
  } | null>(() => initialGooglePrefill ?? activeDraft?.googleAccount ?? null);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirmPassword, setShowSignupConfirmPassword] = useState(false);
  const [orgName, setOrgName] = useState(() => activeDraft?.orgName ?? '');
  const [registrationNumber, setRegistrationNumber] = useState(
    () => activeDraft?.registrationNumber ?? '',
  );
  const [address, setAddress] = useState(() => activeDraft?.address ?? '');
  const [city, setCity] = useState(() => activeDraft?.city ?? 'Chennai');
  const [latitude, setLatitude] = useState<number | null>(() => activeDraft?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(() => activeDraft?.longitude ?? null);
  const [addressAutoDetected, setAddressAutoDetected] = useState(
    () => activeDraft?.addressAutoDetected ?? false,
  );
  const [contactEmail, setContactEmail] = useState(() => activeDraft?.contactEmail ?? '');
  const [contactPhone, setContactPhone] = useState(() => activeDraft?.contactPhone ?? '');

  const [fullName, setFullName] = useState(
    () => initialGooglePrefill?.fullName ?? activeDraft?.fullName ?? '',
  );
  const [loginEmail, setLoginEmail] = useState(
    () => initialGooglePrefill?.email ?? activeDraft?.loginEmail ?? '',
  );
  const [emailVerification, setEmailVerification] = useState<{
    email: string;
    token: string;
  } | null>(() => activeDraft?.emailVerification ?? null);
  const [otpSentEmail, setOtpSentEmail] = useState('');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpInfo, setOtpInfo] = useState('');
  const [userPhone, setUserPhone] = useState(() => activeDraft?.userPhone ?? '');

  const updateLoginEmail = (nextEmail: string) => {
    setLoginEmail(nextEmail);
    const normalized = nextEmail.trim().toLowerCase();
    if (emailVerification && emailVerification.email !== normalized) {
      setEmailVerification(null);
    }
    if (otpSentEmail && otpSentEmail !== normalized) {
      setOtpSentEmail('');
      setOtpCodeInput('');
      setOtpInfo('');
    }
    if (otpError) {
      setOtpError('');
    }
  };

  const normalizedLoginEmail = loginEmail.trim().toLowerCase();
  const isEmailOtpVerified = Boolean(
    emailVerification && emailVerification.email === normalizedLoginEmail,
  );
  const [password, setPassword] = useState(() => activeDraft?.password ?? '');
  const [confirmPassword, setConfirmPassword] = useState(() => activeDraft?.confirmPassword ?? '');
  const [submitting, setSubmitting] = useState(false);

  const [offersFood, setOffersFood] = useState(() => activeDraft?.offersFood ?? true);
  const [offersGoods, setOffersGoods] = useState(() => activeDraft?.offersGoods ?? false);
  const [providerClassification, setProviderClassification] =
    useState<ProviderClassification | ''>(() => activeDraft?.providerClassification ?? 'REGULAR');

  // Event-Based individual organiser fields (only active when PROVIDER + EVENT_BASED)
  const [eventName, setEventName] = useState(() => activeDraft?.eventName ?? '');
  const [eventDate, setEventDate] = useState(() => activeDraft?.eventDate ?? '');
  const [eventLocation, setEventLocation] = useState(() => activeDraft?.eventLocation ?? '');
  const [aadhaarDoc, setAadhaarDoc] = useState<UploadedPreviewFile | null>(
    () => activeDraft?.aadhaarDoc ?? null,
  );
  const [panDoc, setPanDoc] = useState<UploadedPreviewFile | null>(
    () => activeDraft?.panDoc ?? null,
  );
  const [photoDoc, setPhotoDoc] = useState<UploadedPreviewFile | null>(
    () => activeDraft?.photoDoc ?? null,
  );
  const [identityDeclarationAccepted, setIdentityDeclarationAccepted] = useState(
    () => activeDraft?.identityDeclarationAccepted ?? false,
  );

  const isEventIndividual =
    organisationType === 'PROVIDER' && providerClassification === 'EVENT_BASED';

  const [docType, setDocType] = useState<DocumentType>(
    () => activeDraft?.docType ?? 'ORG_REGISTRATION',
  );
  const [customDocLabel, setCustomDocLabel] = useState(() => activeDraft?.customDocLabel ?? '');
  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
    fileSizeBytes: number;
    rawFile?: File;
  } | null>(() => activeDraft?.selectedFile ?? null);
  const [submitImmediately, setSubmitImmediately] = useState(
    () => activeDraft?.submitImmediately ?? true,
  );
  const [acceptsMoneyDonations, setAcceptsMoneyDonations] = useState(
    () => activeDraft?.acceptsMoneyDonations ?? false,
  );
  const [trustPayment, setTrustPayment] = useState<TrustPaymentFormValues>(
    () => activeDraft?.trustPayment ?? EMPTY_TRUST_PAYMENT_VALUES,
  );
  const [showStep1Errors, setShowStep1Errors] = useState(false);
  const [showStep2Errors, setShowStep2Errors] = useState(false);
  const [error, setError] = useState('');

  // Keep verified onboarding draft intact when navigating between Home / public pages and back to /register
  useEffect(() => {
    if (draftCompletedRef.current) return;
    if (step === 0) return;
    if (!googleAccount && !emailVerification) return;
    setRegistrationDraft({
      step: step as 1 | 2 | 3,
      organisationType,
      googleAccount,
      emailVerification,
      password,
      confirmPassword,
      orgName,
      registrationNumber,
      address,
      city,
      latitude,
      longitude,
      addressAutoDetected,
      contactEmail,
      contactPhone,
      fullName,
      loginEmail,
      userPhone,
      offersFood,
      offersGoods,
      providerClassification,
      eventName,
      eventDate,
      eventLocation,
      aadhaarDoc,
      panDoc,
      photoDoc,
      identityDeclarationAccepted,
      docType,
      customDocLabel,
      selectedFile,
      submitImmediately,
      acceptsMoneyDonations,
      trustPayment,
    });
  }, [
    step,
    organisationType,
    googleAccount,
    emailVerification,
    password,
    confirmPassword,
    orgName,
    registrationNumber,
    address,
    city,
    latitude,
    longitude,
    addressAutoDetected,
    contactEmail,
    contactPhone,
    fullName,
    loginEmail,
    userPhone,
    offersFood,
    offersGoods,
    providerClassification,
    eventName,
    eventDate,
    eventLocation,
    aadhaarDoc,
    panDoc,
    photoDoc,
    identityDeclarationAccepted,
    docType,
    customDocLabel,
    selectedFile,
    submitImmediately,
    acceptsMoneyDonations,
    trustPayment,
    setRegistrationDraft,
  ]);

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
      setError(tr('Only PDF, JPG, or PNG files are allowed (max 2 MB).', 'PDF, JPG அல்லது PNG கோப்புகள் மட்டுமே அனுமதிக்கப்படும் (அதிகபட்சம் 2 MB).'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(tr('File size must not exceed 2 MB.', 'கோப்பின் அளவு 2 MB-ஐத் தாண்டக் கூடாது.'));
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
        validatePersonName(fullName, trText('Full Name', 'முழுப் பெயர்')),
        validateEmailFormat(loginEmail, trText('Email Address', 'Email முகவரி')),
        validatePhoneFormat(userPhone, trText('Mobile Number', 'Mobile எண்')),
        validateEventName(eventName),
        !eventDate.trim()
          ? trText('Event Date is required.', 'நிகழ்வு தேதி அவசியம்.')
          : eventDate.trim() < getIstDateStr()
            ? trText('Event Date cannot be in the past.', 'நிகழ்வு தேதி கடந்த நாளாக இருக்கக் கூடாது.')
            : null,
        validateAddressOrLocation(eventLocation, trText('Event Location', 'நிகழ்வு இடம்')),
        !city.trim() ? trText('Please select a Tamil Nadu District.', 'தமிழ்நாடு மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.') : null,
      ];
      const firstErr = checks.find(Boolean);
      if (firstErr) {
        setError(firstErr);
        scrollToFirstInvalidField();
        return false;
      }
      if (!offersFood && !offersGoods) {
        setError(
          trText(
            'Providers must enable at least Food or Goods donation capability.',
            'Providers உணவு அல்லது பொருள் நன்கொடை வசதியில் ஒன்றையாவது தேர்வு செய்ய வேண்டும்.',
          ),
        );
        return false;
      }
      return true;
    }

    const checks = [
      validateOrganisationName(orgName, organisationType === 'NGO'),
      validateRegistrationNumber(registrationNumber, organisationType === 'NGO'),
      validateAddressOrLocation(
        address,
        organisationType === 'NGO'
          ? trText('Registered Trust / NGO Address', 'Trust / NGO முகவரி')
          : trText('Business / Kitchen Address', 'நிறுவன / சமையலறை முகவரி'),
      ),
      !city.trim() ? trText('Please select a Tamil Nadu District.', 'தமிழ்நாடு மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.') : null,
    ];
    const firstErr = checks.find(Boolean);
    if (firstErr) {
      setError(firstErr);
      scrollToFirstInvalidField();
      return false;
    }
    if (organisationType === 'PROVIDER' && !offersFood && !offersGoods) {
      setError(
        trText(
          'Providers must enable at least Food or Goods donation capability.',
          'Providers உணவு அல்லது பொருள் நன்கொடை வசதியில் ஒன்றையாவது தேர்வு செய்ய வேண்டும்.',
        ),
      );
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    setError('');
    setShowStep2Errors(true);
    if (!isEventIndividual) {
      const contactChecks = [
        validatePersonName(fullName, trText('Primary User Name', 'பயனர் பெயர்')),
        validateEmailFormat(loginEmail, 'Login Email'),
        validatePhoneFormat(userPhone, trText('User Phone', 'பயனர் Phone எண்')),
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
          trText(
            'At least one supporting verification document is required to submit for Admin review (or uncheck submit immediately to save as PENDING draft).',
            'Admin ஆய்வுக்குச் சமர்ப்பிக்க குறைந்தது ஒரு ஆதார ஆவணம் அவசியம்.',
          ),
        );
        return false;
      }
      if (
        submitImmediately &&
        docType === 'OTHER' &&
        !REGEX_PATTERNS.customDocLabel.test(customDocLabel.trim())
      ) {
        setError(
          trText(
            'Enter a valid Custom Document Description (at least 4 characters with letters).',
            'சரியான ஆவண விளக்கத்தை உள்ளிடவும் (குறைந்தது 4 எழுத்துகள்).',
          ),
        );
        scrollToFirstInvalidField();
        return false;
      }
    } else {
      if (!identityDeclarationAccepted) {
        setError(
          trText(
            'Please confirm the declaration that the submitted details and identity documents belong to you.',
            'சமர்ப்பித்த விவரங்களும் அடையாள ஆவணங்களும் உங்களுடையவை என்பதை உறுதிப்படுத்தவும்.',
          ),
        );
        return false;
      }
      if (submitImmediately && (!aadhaarDoc || !photoDoc)) {
        setError(
          trText(
            'Please upload your Aadhaar Card and a recent photograph / profile photo to submit for identity verification.',
            'Verification-க்கு உங்கள் Aadhaar Card மற்றும் சமீபத்திய புகைப்படத்தை upload செய்யவும்.',
          ),
        );
        return false;
      }
    }
    const normalizedLogin = loginEmail.trim().toLowerCase();
    const emailOtpVerified = Boolean(emailVerification && emailVerification.email === normalizedLogin);
    if (!googleAccount && !emailOtpVerified) {
      const msg = trText(
        'Please verify your Login Email with the 6-digit email verification code before continuing (or use Sign up with Google).',
        'தொடர்வதற்கு முன் உங்கள் Login Email-க்கு அனுப்பப்பட்ட 6-இலக்க குறியீட்டைப் பயன்படுத்தி சரிபார்க்கவும் (அல்லது Google மூலம் பதிவு செய்யலாம்).',
      );
      setError(msg);
      setOtpError(msg);
      scrollToFirstInvalidField();
      return false;
    }

    const hasCustomPassword = Boolean(password || confirmPassword);
    if (!googleAccount || hasCustomPassword) {
      const pwdErr = validatePasswordStrength(password, 'Password');
      if (pwdErr) {
        setError(pwdErr);
        scrollToFirstInvalidField();
        return false;
      }
      if (password !== confirmPassword) {
        setError(
          trText(
            'Password and Confirm Password do not match.',
            'Password மற்றும் Confirm Password பொருந்தவில்லை.',
          ),
        );
        scrollToFirstInvalidField();
        return false;
      }
    }
    return true;
  };

  const handleSendEmailOtp = async () => {
    setError('');
    setOtpError('');
    setOtpInfo('');
    const emailErr = validateEmailFormat(loginEmail, 'Login Email');
    if (emailErr) {
      setOtpError(emailErr);
      return;
    }
    const pwdErr = validatePasswordStrength(password, 'Password');
    if (pwdErr) {
      setOtpError(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setOtpError(
        trText(
          'Password and Confirm Password do not match.',
          'Password மற்றும் Confirm Password பொருந்தவில்லை.',
        ),
      );
      return;
    }

    const targetEmail = loginEmail.trim().toLowerCase();
    setOtpBusy(true);
    const ok = await runAsyncAction(
      async () => {
        try {
          return await pagirvuApiService.sendRegistrationEmailOtp(targetEmail);
        } catch (err) {
          setOtpError(
            err instanceof Error && err.message
              ? err.message
              : tr(
                  'Unable to send verification code right now.',
                  'இப்போது சரிபார்ப்புக் குறியீட்டை அனுப்ப முடியவில்லை.',
                ),
          );
          throw err;
        }
      },
      { skipSync: true },
    );
    setOtpBusy(false);

    if (ok) {
      setOtpSentEmail(targetEmail);
      setOtpCodeInput('');
      setOtpInfo(
        tr(
          `6-digit verification code sent to ${targetEmail}. Enter it below to verify your email and continue.`,
          `${targetEmail} முகவரிக்கு 6-இலக்க சரிபார்ப்புக் குறியீடு அனுப்பப்பட்டது. தொடர கீழே உள்ளிடவும்.`,
        ),
      );
    }
  };

  const handleVerifyEmailOtp = async () => {
    setError('');
    setOtpError('');
    const pwdErr = validatePasswordStrength(password, 'Password');
    if (pwdErr) {
      setOtpError(pwdErr);
      return;
    }
    if (password !== confirmPassword) {
      setOtpError(
        trText(
          'Password and Confirm Password do not match.',
          'Password மற்றும் Confirm Password பொருந்தவில்லை.',
        ),
      );
      return;
    }
    const cleanCode = otpCodeInput.trim();
    if (!/^[0-9]{6}$/.test(cleanCode)) {
      setOtpError(
        tr('Please enter the 6-digit numeric verification code.', '6-இலக்க எண் குறியீட்டை உள்ளிடவும்.'),
      );
      return;
    }

    const targetEmail = loginEmail.trim().toLowerCase();
    setOtpBusy(true);
    let verifiedOk = false;
    const ok = await runAsyncAction(
      async () => {
        try {
          const res = await pagirvuApiService.verifyRegistrationEmailOtp(targetEmail, cleanCode);
          setEmailVerification({
            email: res.verifiedEmail.trim().toLowerCase(),
            token: res.verificationToken,
          });
          setOtpCodeInput('');
          setOtpInfo('');
          verifiedOk = true;
          return tr('Email verified! Continue setting up your organisation.', 'Email சரிபார்க்கப்பட்டது! உங்கள் நிறுவன விவரங்களைப் பூர்த்தி செய்க.');
        } catch (err) {
          setOtpError(
            err instanceof Error && err.message
              ? err.message
              : tr('Invalid or expired verification code.', 'சரிபார்ப்புக் குறியீடு தவறானது அல்லது காலாவதியானது.'),
          );
          throw err;
        }
      },
      { skipSync: true },
    );
    setOtpBusy(false);
    if (ok && verifiedOk) {
      setStep(1);
    }
  };

  const handleGoogleSignupCredential = async (idToken: string) => {
    setError('');
    setOtpError('');
    setSubmitting(true);
    let existingUserRole: UserRole | null = null;
    let proceededWithGoogle = false;
    const ok = await runAsyncAction(
      async () => {
        try {
          const res: GoogleAuthResult = await pagirvuApiService.loginWithGoogle(idToken);
          if (res.authenticated && res.auth) {
            existingUserRole = res.auth.user.role as UserRole;
            return tr(
              `Welcome back, ${res.auth.user.fullName}`,
              `நல்வரவு, ${res.auth.user.fullName}`,
            );
          }
          if (res.googlePrefill) {
            const nextPrefill = {
              email: res.googlePrefill.email,
              fullName: res.googlePrefill.fullName,
              idToken,
            };
            setGoogleAccount(nextPrefill);
            setEmailVerification(null);
            setOtpSentEmail('');
            setOtpCodeInput('');
            setPassword('');
            setConfirmPassword('');
            setLoginEmail(res.googlePrefill.email);
            setFullName((prev) => (prev.trim() ? prev : res.googlePrefill!.fullName));
            proceededWithGoogle = true;
          }
          return tr(
            'Google account verified! Complete organisation details to finish registering.',
            'Google கணக்கு சரிபார்க்கப்பட்டது! நிறுவன விவரங்களை பூர்த்தி செய்து பதிவை முடிக்கவும்.',
          );
        } catch (err) {
          setError(
            err instanceof Error && err.message
              ? err.message
              : tr(
                  'Unable to verify Google account. Please use Email & Password registration.',
                  'Google கணக்கை சரிபார்க்க முடியவில்லை. Email & Password மூலம் பதிவு செய்யலாம்.',
                ),
          );
          throw err;
        }
      },
      { skipSync: true },
    );

    setSubmitting(false);
    if (ok && existingUserRole) {
      await refreshWorkspace();
      const roleHome: Record<UserRole, string> = {
        MANAGER_OWNER: '/manager',
        ADMIN: '/admin',
        PROVIDER: '/provider',
        NGO: '/ngo',
      };
      navigate(roleHome[existingUserRole] ?? '/', { replace: true });
    } else if (ok && proceededWithGoogle) {
      setStep(1);
    }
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
          ...(password.trim() ? { password } : {}),
          ...(googleAccount?.idToken ? { googleIdToken: googleAccount.idToken } : {}),
          ...(!googleAccount && emailVerification?.token
            ? { emailVerificationToken: emailVerification.token }
            : {}),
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
      draftCompletedRef.current = true;
      clearRegistrationDraft();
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
      setGoogleAccount(null);
      setEmailVerification(null);
      setOtpSentEmail('');
      setOtpCodeInput('');
      setOtpError('');
      setOtpInfo('');
      navigate(
        partialRedirectPath ?? (organisationType === 'PROVIDER' ? '/provider' : '/ngo'),
      );
    }
  };

  if (step === 0) {
    const codeSentForCurrentEmail = Boolean(
      otpSentEmail && otpSentEmail === normalizedLoginEmail,
    );

    return (
      <div className="mx-auto max-w-[488px] px-4 py-10 sm:px-6">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800">
            <KeyRound className="h-3.5 w-3.5" />
            {tr('Pagirvu Account Sign Up', 'Pagirvu கணக்குப் பதிவு')}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-navy-900">
            {tr('Create Your Account', 'புதிய கணக்கை உருவாக்கவும்')}
          </h1>
          <p className="mt-1 text-xs text-[#64716D]">
            {tr(
              'Sign up with Google or create your account using Email + Password and confirm with a 6-digit code sent to your Gmail.',
              'Google மூலம் உடனே பதிவு செய்யலாம் அல்லது Email + Password உள்ளிட்டு Gmail-க்கு வரும் 6-இலக்க குறியீட்டால் சரிபார்க்கலாம்.',
            )}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (codeSentForCurrentEmail && otpCodeInput.length === 6) {
                void handleVerifyEmailOtp();
              } else {
                void handleSendEmailOtp();
              }
            }}
            className="mt-6 space-y-4"
          >
            {(otpError || error) && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {otpError || error}
              </div>
            )}

            <div>
              <label htmlFor="reg-signup-email" className="block text-xs font-medium text-[#46524E]">
                {tr('Email Address *', 'Email முகவரி *')}
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
                <input
                  id="reg-signup-email"
                  name="reg_signup_email"
                  type="email"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => updateLoginEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#D8DFDA] py-2.5 pl-9 pr-3.5 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="you@gmail.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-signup-password" className="block text-xs font-medium text-[#46524E]">
                {tr('Password (min 8 chars) *', 'Password (குறைந்தது 8 எழுத்துகள்) *')}
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
                <input
                  id="reg-signup-password"
                  name="reg_signup_password"
                  type={showSignupPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#D8DFDA] py-2.5 pl-9 pr-10 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder={tr('Create a strong password', 'பாதுகாப்பான Password உருவாக்குக')}
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword((v) => !v)}
                  aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-[#7E8985] hover:text-[#64716D]"
                >
                  {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#64716D]">
                {tr(
                  'Minimum 8 characters with at least 1 uppercase letter (A-Z) and 1 special character (e.g. @, #, $, !).',
                  'குறைந்தது 8 எழுத்துகளுடன், 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (எ.கா: @, #, $, !) இருக்க வேண்டும்.',
                )}
              </p>
            </div>

            <div>
              <label htmlFor="reg-signup-confirm-password" className="block text-xs font-medium text-[#46524E]">
                {tr('Confirm Password *', 'Password உறுதிசெய்க *')}
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
                <input
                  id="reg-signup-confirm-password"
                  name="reg_signup_confirm_password"
                  type={showSignupConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#D8DFDA] py-2.5 pl-9 pr-10 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder={tr('Re-enter your password', 'Password-ஐ மீண்டும் உள்ளிடவும்')}
                />
                <button
                  type="button"
                  onClick={() => setShowSignupConfirmPassword((v) => !v)}
                  aria-label={showSignupConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-2.5 text-[#7E8985] hover:text-[#64716D]"
                >
                  {showSignupConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {!codeSentForCurrentEmail ? (
              <button
                type="submit"
                disabled={otpBusy || submitting}
                className="w-full rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] transition-colors disabled:opacity-60"
              >
                {otpBusy
                  ? tr('Sending Verification Code...', 'சரிபார்ப்புக் குறியீடு அனுப்பப்படுகிறது...')
                  : tr('Verify & Send Code', 'சரிபார் & Code அனுப்பு')}
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                {otpInfo && <p className="text-xs text-emerald-950">{otpInfo}</p>}
                <div>
                  <label htmlFor="reg-signup-otp" className="block text-xs font-semibold text-navy-900">
                    {tr('Enter 6-Digit Verification Code *', '6-இலக்க சரிபார்ப்புக் குறியீட்டை உள்ளிடவும் *')}
                  </label>
                  <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="reg-signup-otp"
                      name="reg_signup_otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otpCodeInput}
                      onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full rounded-lg border border-[#D8DFDA] bg-white px-3.5 py-2 text-center font-mono text-base tracking-[0.3em] sm:flex-1"
                      placeholder="123456"
                    />
                    <button
                      type="button"
                      disabled={otpBusy || otpCodeInput.length !== 6}
                      onClick={() => void handleVerifyEmailOtp()}
                      className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837] transition-colors disabled:opacity-50"
                    >
                      {otpBusy ? tr('Verifying...', 'சரிபார்க்கிறது...') : tr('Verify & Continue →', 'சரிபார் & தொடர்க →')}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#46524E]">
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={() => void handleSendEmailOtp()}
                    className="font-semibold text-[#126B43] hover:underline disabled:opacity-50"
                  >
                    {tr('Resend code', 'குறியீட்டை மீண்டும் அனுப்பு')}
                  </button>
                  <span>{tr('Check Inbox, Promotions, or Spam', 'Inbox / Promotions / Spam பார்க்கவும்')}</span>
                </div>
              </div>
            )}
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5E9E6]" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64716D]">
              {tr('or', 'அல்லது')}
            </span>
            <div className="h-px flex-1 bg-[#E5E9E6]" />
          </div>

          <GoogleSignInButton
            mode="signup"
            disabled={submitting || otpBusy}
            onCredential={handleGoogleSignupCredential}
            onError={(msg) => setError(msg)}
          />

          <div className="mt-5 border-t border-[#E5E9E6] pt-4 text-center text-xs text-[#64716D]">
            {tr('Already have a Pagirvu account?', 'ஏற்கனவே Pagirvu கணக்கு உள்ளதா?')}{' '}
            <Link to="/login" className="font-semibold text-forest-800 hover:underline">
              {tr('Sign In', 'Login செய்க')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
          {tr('Organisation Onboarding', 'நிறுவனப் பதிவு')}
        </span>
        <h1 className="mt-1 text-3xl font-bold text-navy-900">
          {tr('Register Your Organisation on Pagirvu', 'Pagirvu-ல் உங்கள் நிறுவனத்தைப் பதிவு செய்க')}
        </h1>
        <p className="mt-1 text-sm text-[#64716D]">
          {tr(
            'Public registration supports Provider and Trust / NGO organisations only (1 organisation + 1 primary user account). New registrations start in PENDING status.',
            'Provider மற்றும் Trust / NGO நிறுவனங்கள் மட்டுமே இங்கு பதிவு செய்ய முடியும். புதிய பதிவுகள் PENDING நிலையில் தொடங்கும்.',
          )}
        </p>
      </div>

      {/* Stepper */}
      <div className="mb-6 grid grid-cols-3 gap-2">
        {[
          { num: 1, label: tr('1. Organisation & Type', '1. நிறுவனம் & வகை') },
          { num: 2, label: tr('2. Primary User & Docs', '2. பயனர் & ஆவணங்கள்') },
          { num: 3, label: tr('3. Review & Submit', '3. சரிபார் & சமர்ப்பி') },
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
                {tr('Select Organisation Type *', 'நிறுவன வகையைத் தேர்ந்தெடுக்கவும் *')}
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
                      {tr(
                        'Companies, cafeterias, hotels, caterers, or corporate goods donors.',
                        'நிறுவனங்கள், உணவகங்கள், ஹோட்டல்கள், கேட்டரர்கள் அல்லது பொருள் நன்கொடையாளர்கள்.',
                      )}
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
                      {tr(
                        'Charitable trusts and non-governmental organisations publishing needs.',
                        'தேவைகளைப் பதிவிடும் பதிவு செய்யப்பட்ட Trusts மற்றும் NGOs.',
                      )}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {organisationType === 'PROVIDER' && (
              <div className="space-y-4 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4">
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {tr('Donation Capabilities (Select one or both) *', 'நன்கொடைத் திறன்கள் (ஒன்று அல்லது இரண்டும்) *')}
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
                      {tr('Offers Prepared Food (Surplus / Planned)', 'சமைத்த உணவு வழங்குதல் (உபரி / திட்டமிட்டது)')}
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
                      {tr('Offers Essential Goods & Gifts', 'அத்தியாவசியப் பொருட்கள் வழங்குதல்')}
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    {tr(
                      'Provider Classification (Optional for goods-only providers)',
                      'Provider வகை (பொருட்கள் மட்டும் வழங்கினால் விருப்பம்)',
                    )}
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
                    className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm sm:max-w-md"
                  >
                    <option value="">{tr('Not applicable (Goods-only)', 'பொருந்தாது (பொருட்கள் மட்டும்)')}</option>
                    <option value="REGULAR">{tr('Regular (Cafeteria / Hotel / Kitchen)', 'நிரந்தரம் (உணவகம் / ஹோட்டல் / சமையலறை)')}</option>
                    <option value="EVENT_BASED">{tr('Event-Based (Caterer / Venue)', 'நிகழ்வு அடிப்படையில் (திருமணம் / விழா)')}</option>
                    <option value="BOTH">{tr('Both Regular & Event-Based', 'இரண்டுமே (நிரந்தரம் & நிகழ்வு)')}</option>
                  </select>
                </div>
              </div>
            )}

            {isEventIndividual ? (
              <div className="space-y-4 rounded-xl border border-[#C6E6CC] bg-[#F2FAF5]/60 p-4 sm:p-5">
                <div className="border-b border-[#DCE7DE] pb-2.5">
                  <h2 className="text-sm font-semibold text-navy-900">
                    {tr('Event Organiser Details', 'நிகழ்வு ஏற்பாட்டாளர் விவரங்கள்')}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64716D]">
                    {tr(
                      'Individual wedding, birthday, and family-function organisers register directly without company/organisation registration numbers.',
                      'திருமணம், பிறந்தநாள், குடும்ப விழா ஏற்பாட்டாளர்கள் நிறுவன Registration எண் இல்லாமலேயே பதிவு செய்யலாம்.',
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {(() => {
                    const fnErr = showFieldErr(
                      validatePersonName(fullName, tr('Full Name', 'முழுப் பெயர்')),
                      fullName,
                      showStep1Errors,
                    );
                    const emErr = showFieldErr(
                      validateEmailFormat(loginEmail, tr('Email Address', 'Email முகவரி')),
                      loginEmail,
                      showStep1Errors,
                    );
                    const phErr = showFieldErr(
                      validatePhoneFormat(userPhone, tr('Mobile Number', 'Mobile எண்')),
                      userPhone,
                      showStep1Errors,
                    );
                    return (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-[#46524E]">
                            {tr('Full Name *', 'முழுப் பெயர் *')}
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
                            placeholder={tr('Your full name', 'உங்கள் முழுப் பெயர்')}
                          />
                          {fnErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{fnErr}</p>}
                        </div>
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label className="block text-xs font-medium text-[#46524E]">
                              Email {tr('Address *', 'முகவரி *')}
                            </label>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              {googleAccount ? tr('Google Verified', 'Google சரிபார்க்கப்பட்டது') : tr('Verified ✓', 'சரிபார்க்கப்பட்டது ✓')}
                            </span>
                          </div>
                          <div className="relative mt-1">
                            <input
                              id="reg-event-email"
                              name="regEventEmail"
                              type="email"
                              autoComplete="off"
                              readOnly
                              disabled
                              aria-invalid={Boolean(emErr)}
                              value={loginEmail}
                              className="w-full cursor-not-allowed rounded-lg border border-emerald-300 bg-[#F2FAF5]/80 px-3 py-2 pr-8 text-sm text-[#46524E]"
                              placeholder="you@example.com"
                            />
                            <Lock className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-emerald-700" aria-hidden="true" />
                          </div>
                          {emErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{emErr}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#46524E]">
                            Mobile {tr('Number *', 'எண் *')}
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
                      {tr('Event Name *', 'நிகழ்வின் பெயர் *')}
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
                      placeholder={tr(
                        'e.g. Wedding, Birthday Party, Family Function, Corporate Event',
                        'எ.கா: திருமணம், பிறந்தநாள், குடும்ப விழா',
                      )}
                    />
                    {showFieldErr(validateEventName(eventName), eventName, showStep1Errors) && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        {showFieldErr(validateEventName(eventName), eventName, showStep1Errors)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {tr('Event Date *', 'நிகழ்வு தேதி *')}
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
                        {tr('Event Date is required.', 'நிகழ்வு தேதி அவசியம்.')}
                      </p>
                    )}
                    {showStep1Errors && eventDate.trim() && eventDate.trim() < getIstDateStr() && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        {tr('Event Date cannot be in the past.', 'நிகழ்வு தேதி கடந்த நாளாக இருக்கக் கூடாது.')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#46524E]">
                      {tr('Event Location *', 'நிகழ்வு நடைபெறும் இடம் *')}
                    </label>
                    <input
                      type="text"
                      aria-invalid={Boolean(
                        showFieldErr(
                          validateAddressOrLocation(eventLocation, tr('Event Location', 'நிகழ்வு இடம்')),
                          eventLocation,
                          showStep1Errors,
                        ),
                      )}
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${regErrCls(
                        Boolean(
                          showFieldErr(
                            validateAddressOrLocation(eventLocation, tr('Event Location', 'நிகழ்வு இடம்')),
                            eventLocation,
                            showStep1Errors,
                          ),
                        ),
                      )}`}
                      placeholder={tr('Hall / venue name, street, landmark', 'மண்டபம் / இடத்தின் பெயர், தெரு, பகுதி')}
                    />
                    {showFieldErr(
                      validateAddressOrLocation(eventLocation, tr('Event Location', 'நிகழ்வு இடம்')),
                      eventLocation,
                      showStep1Errors,
                    ) && (
                      <p className="mt-1 text-[11px] font-medium text-rose-700">
                        {showFieldErr(
                          validateAddressOrLocation(eventLocation, tr('Event Location', 'நிகழ்வு இடம்')),
                          eventLocation,
                          showStep1Errors,
                        )}
                      </p>
                    )}
                    <AddressCheckBanner visible={addressAutoDetected} detectedDistrict={city} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {tr('Tamil Nadu District *', 'தமிழ்நாடு மாவட்டம் *')}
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
                  title={tr('Pin Event Venue on Map (Optional)', 'நிகழ்வு இடத்தை Map-ல் குறிக்கவும் (விருப்பம்)')}
                  subtitle={tr(
                    'Click "Use Current Location" or drop a pin at the wedding hall / event venue to detect District & exact coordinates.',
                    'மாவட்டம் மற்றும் GPS இடத்தைக் கண்டறிய "தற்போதைய இடம் (Location)" அல்லது Map Pin பயன்படுத்தவும்.',
                  )}
                  pinLabel={tr('Event Venue Pin', 'நிகழ்வு இடம் Pin')}
                  heightClass="h-56"
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {organisationType === 'NGO'
                        ? tr('Trust / NGO Name *', 'Trust / NGO பெயர் *')
                        : tr('Organisation / Business Name *', 'நிறுவனம் / வணிக பெயர் *')}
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
                        : tr('Minimum 5 characters (letters required).', 'குறைந்தது 5 எழுத்துகள் தேவை.')}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {organisationType === 'NGO'
                        ? tr('Trust Deed / Society / NGO Darpan Number *', 'Trust / Society / NGO Darpan எண் *')
                        : tr('Company / Udyam / FSSAI Registration Number *', 'Company / UDYAM / FSSAI Registration எண் *')}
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
                          ? tr('Format: 6–40 chars with at least 4 digits (e.g., TN/2021/0045218).', '6–40 எழுத்துகள், குறைந்தது 4 எண்கள் (எ.கா: TN/2021/0045218).')
                          : tr('Format: 6–40 chars with at least 4 digits (e.g., UDYAM-TN-02-001122).', '6–40 எழுத்துகள், குறைந்தது 4 எண்கள் (எ.கா: UDYAM-TN-02-001122).')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#46524E]">
                      {organisationType === 'NGO'
                        ? tr('Registered Trust / NGO Address *', 'பதிவு செய்யப்பட்ட Trust / NGO முகவரி *')
                        : tr('Business / Kitchen Address *', 'நிறுவன / சமையலறை முகவரி *')}
                    </label>
                    <input
                      id="reg-org-address"
                      name="regOrgAddress"
                      type="text"
                      autoComplete="off"
                      aria-invalid={Boolean(
                        (showStep1Errors || address.trim()) &&
                          validateAddressOrLocation(address, tr('Address', 'முகவரி')),
                      )}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:border-forest-700 focus:outline-none ${
                        (showStep1Errors || address.trim()) &&
                        validateAddressOrLocation(address, tr('Address', 'முகவரி'))
                          ? 'border-rose-500 bg-rose-50/40'
                          : 'border-[#D8DFDA]'
                      }`}
                      placeholder="No. 15, GST Road, Tambaram, Chennai 600045"
                    />
                    <p
                      className={`mt-1 text-[11px] ${
                        (showStep1Errors || address.trim()) &&
                        validateAddressOrLocation(address, tr('Address', 'முகவரி'))
                          ? 'text-rose-700 font-medium'
                          : 'text-[#64716D]'
                      }`}
                    >
                      {(showStep1Errors || address.trim()) &&
                      validateAddressOrLocation(address, tr('Address', 'முகவரி'))
                        ? validateAddressOrLocation(address, tr('Address', 'முகவரி'))
                        : tr(
                            'Enter complete street, area, and PIN code (min 10 characters).',
                            'தெரு, பகுதி மற்றும் PIN Code உடன் முழு முகவரியை உள்ளிடவும் (குறைந்தது 10 எழுத்துகள்).',
                          )}
                    </p>
                    <AddressCheckBanner visible={addressAutoDetected} detectedDistrict={city} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#46524E]">
                      {tr('Tamil Nadu District *', 'தமிழ்நாடு மாவட்டம் *')}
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
                      ? tr('Pin Trust / NGO Location on Map (Optional)', 'Trust / NGO இடத்தை Map-ல் குறிக்கவும் (விருப்பம்)')
                      : tr('Pin Business / Kitchen Location on Map (Optional)', 'நிறுவன இடத்தை Map-ல் குறிக்கவும் (விருப்பம்)')
                  }
                  subtitle={tr(
                    'Click "Use Current Location" or drop a pin to auto-select your Tamil Nadu District and get accurate food distance matching.',
                    'உங்கள் தமிழ்நாடு மாவட்டத்தைத் தேர்ந்தெடுக்க மற்றும் துல்லிய தூரக் கணக்கீட்டுக்கு "தற்போதைய இடம் (Location)" அல்லது Map Pin பயன்படுத்துக.',
                  )}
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
                {tr('Continue to User & Documents →', 'பயனர் & ஆவணங்களுக்குத் தொடர்க →')}
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div key="register-step-2" className="space-y-5">
            {isEventIndividual ? (
              <>
                <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-4 py-3 text-xs text-[#46524E]">
                  {tr('Registering as', 'பதிவு செய்பவர்:')}{' '}
                  <strong className="text-navy-900">{fullName}</strong> ({loginEmail} • {userPhone}){' '}
                  • <strong className="text-navy-900">{eventName}</strong> ({city})
                </div>

                <div className="space-y-4 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E5E9E6] pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-navy-900">
                        {tr('Identity Verification Documents', 'அடையாள Verification ஆவணங்கள்')}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#64716D]">
                        {tr(
                          'Accepted formats: JPG, PNG, PDF (max 2 MB each). Files are stored privately for Admin review only and are never displayed publicly.',
                          'ஏற்கப்படும் கோப்புகள்: JPG, PNG, PDF (அதிகபட்சம் 2 MB). இவை Admin சரிபார்ப்புக்கு மட்டுமே; பொதுவில் காட்டப்படாது.',
                        )}
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full border border-[#F6DFB0] bg-[#FFF0D2] px-2.5 py-0.5 text-[11px] font-semibold text-[#94600A]">
                      Status: Pending
                    </span>
                  </div>

                  <div className="rounded-lg border border-[#E5E9E6] bg-white px-3.5 py-2.5 text-[11px] text-[#46524E]">
                    {tr('Verification lifecycle:', 'Verification நிலைகள்:')}{' '}
                    <span className="font-semibold text-[#94600A]">Pending</span> →{' '}
                    <span className="font-semibold text-[#285D99]">Under Review</span> →{' '}
                    <span className="font-semibold text-[#176B3C]">Verified</span> /{' '}
                    <span className="font-semibold text-[#B83D35]">Rejected</span>.{' '}
                    {tr(
                      'Uploading files submits your details to an authorised Admin; it does not auto-verify your account.',
                      'ஆவணங்களை upload செய்வது Admin ஆய்வுக்கு அனுப்ப மட்டுமே; தானாக Verified ஆகாது.',
                    )}
                  </div>

                  <div className="space-y-3">
                    <IdentityDocUploadSlot
                      label={tr('Aadhaar Card (Identity Verification)', 'Aadhaar Card (அடையாளச் சரிபார்ப்பு)')}
                      required={submitImmediately}
                      optionalNote={tr(
                        'Private identity verification only — never exposed in public profiles.',
                        'Admin சரிபார்ப்புக்கு மட்டுமே — பொதுவில் காட்டப்படாது.',
                      )}
                      file={aadhaarDoc}
                      onSelect={setAadhaarDoc}
                      onError={setError}
                    />
                    <IdentityDocUploadSlot
                      label="PAN Card"
                      optionalNote={tr(
                        'Optional, unless legally required for a specific purpose.',
                        'விருப்பத்திற்குரியது.',
                      )}
                      file={panDoc}
                      onSelect={setPanDoc}
                      onError={setError}
                    />
                    <IdentityDocUploadSlot
                      label={tr('Recent Photograph / Profile Photo', 'சமீபத்திய புகைப்படம் / Profile Photo')}
                      required={submitImmediately}
                      optionalNote={tr(
                        'Recent clear photograph of the event organiser.',
                        'நிகழ்வு ஏற்பாட்டாளரின் தெளிவான புகைப்படம்.',
                      )}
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
                      {tr(
                        'I confirm and declare that the submitted details and identity documents belong to me (the person registering) and are genuine. *',
                        'சமர்ப்பித்த விவரங்களும் அடையாள ஆவணங்களும் என்னுடையவை மற்றும் உண்மையானவை என உறுதி கூறுகிறேன். *',
                      )}
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-900">
                    <input
                      type="checkbox"
                      checked={submitImmediately}
                      onChange={(e) => setSubmitImmediately(e.target.checked)}
                      className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                    />
                    {tr(
                      'Submit immediately to Admin verification queue',
                      'உடனடியாக Admin Verification வரிசைக்கு அனுப்பு',
                    )}
                  </label>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {(() => {
                    const pnErr = showFieldErr(
                      validatePersonName(fullName, tr('Primary User Name', 'பயனர் பெயர்')),
                      fullName,
                      showStep2Errors,
                    );
                    const leErr = showFieldErr(
                      validateEmailFormat(loginEmail, 'Login Email'),
                      loginEmail,
                      showStep2Errors,
                    );
                    const upErr = showFieldErr(
                      validatePhoneFormat(userPhone, tr('User Phone', 'பயனர் Phone')),
                      userPhone,
                      showStep2Errors,
                    );
                    return (
                      <>
                        <div>
                          <label htmlFor="reg-primary-name" className="block text-xs font-medium text-[#46524E]">
                            {tr('Primary User Name *', 'முதன்மை பயனர் பெயர் *')}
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
                            placeholder={tr('Full name', 'முழுப் பெயர்')}
                          />
                          {pnErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{pnErr}</p>}
                        </div>
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label htmlFor="reg-login-email" className="block text-xs font-medium text-[#46524E]">
                              Login Email *
                            </label>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              {googleAccount
                                ? tr('Google Verified', 'Google சரிபார்க்கப்பட்டது')
                                : tr('Email Verified ✓', 'Email சரிபார்க்கப்பட்டது ✓')}
                            </span>
                          </div>
                          <div className="relative mt-1">
                            <input
                              id="reg-login-email"
                              name="reg_login_email"
                              type="email"
                              autoComplete="off"
                              readOnly
                              disabled
                              aria-invalid={Boolean(leErr)}
                              value={loginEmail}
                              className="w-full cursor-not-allowed rounded-lg border border-emerald-300 bg-[#F2FAF5]/80 px-3 py-2 pr-8 text-sm text-[#46524E]"
                              placeholder="login@organisation.org"
                            />
                            <Lock className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-emerald-700" aria-hidden="true" />
                          </div>
                          {leErr && <p className="mt-1 text-[11px] font-medium text-rose-700">{leErr}</p>}
                        </div>
                        <div>
                          <label htmlFor="reg-user-phone" className="block text-xs font-medium text-[#46524E]">
                            {tr('User Phone *', 'பயனர் Phone *')}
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
                      {tr(
                        'Supporting Verification Document (PDF / JPG / PNG, max 2 MB)',
                        'ஆதார Verification ஆவணம் (PDF / JPG / PNG, அதிகபட்சம் 2 MB)',
                      )}
                      {submitImmediately ? ' *' : ''}
                    </div>
                  </div>
                  <p className="text-xs text-[#64716D]">
                    {organisationType === 'PROVIDER' && offersFood
                      ? tr(
                          'FSSAI license options are shown because food donation capability is enabled.',
                          'உணவு நன்கொடை தேர்வு செய்யப்பட்டதால் FSSAI License விருப்பம் காட்டப்படுகிறது.',
                        )
                      : tr(
                          'Select an appropriate supporting document for your organisation type.',
                          'உங்கள் நிறுவன வகைக்குப் பொருத்தமான ஆதார ஆவணத்தைத் தேர்ந்தெடுக்கவும்.',
                        )}
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#46524E]">
                        {tr('Document Type', 'ஆவண வகை')}{submitImmediately ? ' *' : ''}
                      </label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value as DocumentType)}
                        className="mt-1 w-full rounded-lg border border-[#D8DFDA] bg-white px-3 py-2 text-sm"
                      >
                        {availableDocTypes.map((dt) => (
                          <option key={dt} value={dt}>
                            {getDocumentTypeLabel(dt, language)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#46524E]">
                        {tr('Choose File', 'கோப்பைத் தேர்வு செய்க')}{submitImmediately ? ' *' : ''}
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
                        {tr('Custom Document Description', 'மற்ற ஆவணத்தின் விளக்கம்')}{submitImmediately ? ' *' : ''}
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
                      {tr('Attached:', 'இணைக்கப்பட்டது:')} <strong>{selectedFile.fileName}</strong>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-navy-900">
                    <input
                      type="checkbox"
                      checked={submitImmediately}
                      onChange={(e) => setSubmitImmediately(e.target.checked)}
                      className="h-4 w-4 rounded border-[#D8DFDA] text-forest-900"
                    />
                    {tr(
                      'Submit immediately for Admin verification queue (requires at least 1 document)',
                      'உடனடியாக Admin Verification வரிசைக்கு அனுப்பு (குறைந்தது 1 ஆவணம் அவசியம்)',
                    )}
                  </label>
                </div>
              </>
            )}

            {(googleAccount || !password) && (
              <div className="space-y-3 rounded-xl border border-[#E5E9E6] bg-white p-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[11px] text-emerald-900">
                  {googleAccount
                    ? tr(
                        'Google Sign-In is connected — you can leave password blank, or optionally set a password below so you can sign in with either Google or Email + Password.',
                        'Google Sign-In இணைக்கப்பட்டுள்ளது — Password காலியாக விடலாம், அல்லது கீழே விருப்பப்படி Password அமைத்து இரண்டு வழிகளிலும் Login செய்யலாம்.',
                      )
                    : tr(
                        'Your email is verified. Enter your account password below before completing registration.',
                        'உங்கள் Email சரிபார்க்கப்பட்டது. பதிவை முடிப்பதற்கு முன் கீழே உங்கள் கணக்கு Password-ஐ உள்ளிடவும்.',
                      )}
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-account-password" className="block text-xs font-medium text-[#46524E]">
                      {googleAccount
                        ? tr('Optional Password (min 8 chars)', 'விருப்ப Password (குறைந்தது 8 எழுத்துகள்)')
                        : tr('Account Password *', 'கணக்கு Password *')}
                    </label>
                    <input
                      id="reg-account-password"
                      name="reg_new_password"
                      type="password"
                      autoComplete="new-password"
                      required={!googleAccount}
                      minLength={googleAccount && !password ? undefined : 8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                      placeholder={googleAccount ? tr('Optional: e.g., StrongPass@123', 'விருப்பம்: எ.கா. StrongPass@123') : tr('e.g., StrongPass@123', 'எ.கா. StrongPass@123')}
                    />
                    <p className="mt-1 text-[11px] text-[#64716D]">
                      {googleAccount
                        ? tr(
                            'If setting a password: 8+ chars, 1 uppercase (A-Z) & 1 special character (@, #, $, !).',
                            'Password சேர்த்தால்: 8+ எழுத்துகள், 1 பெரிய எழுத்து (A-Z) & 1 சிறப்புக் குறியீடு (@, #, $, !).',
                          )
                        : tr(
                            '8–128 chars, with at least 1 uppercase letter (A-Z) and 1 special character (@, #, $, !).',
                            '8–128 எழுத்துகள், குறைந்தது 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (@, #, $, !).',
                          )}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="reg-confirm-password" className="block text-xs font-medium text-[#46524E]">
                      {googleAccount
                        ? tr('Confirm Optional Password', 'Confirm Optional Password')
                        : tr('Confirm Password *', 'Confirm Password *')}
                    </label>
                    <input
                      id="reg-confirm-password"
                      name="reg_confirm_password"
                      type="password"
                      autoComplete="new-password"
                      required={!googleAccount || Boolean(password)}
                      minLength={googleAccount && !password && !confirmPassword ? undefined : 8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
                      placeholder={tr('Re-enter password', 'Password-ஐ மீண்டும் உள்ளிடவும்')}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-sm font-medium text-[#46524E] hover:bg-[#F7F8F6]"
              >
                {tr('← Back', '← பின்செல்')}
              </button>
              <button
                type="button"
                onClick={() => validateStep2() && setStep(3)}
                className="rounded-lg bg-[#126B43] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
              >
                {tr('Review & Submit →', 'சரிபார் & சமர்ப்பி →')}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div key="register-step-3" className="space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-forest-900">
              <ShieldCheck className="h-5 w-5" />
              {tr(
                'Review Organisation Application Before Submitting',
                'சமர்ப்பிப்பதற்கு முன் விண்ணப்ப விவரங்களைச் சரிபார்க்கவும்',
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 text-sm sm:grid-cols-2">
              {isEventIndividual ? (
                <>
                  <div>
                    <p className="text-xs text-[#64716D]">{tr('Registration Category', 'பதிவு வகை')}</p>
                    <p className="font-semibold text-navy-900">
                      {tr('Event-Based Individual Organiser', 'தனிநபர் நிகழ்வு ஏற்பாட்டாளர்')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">{tr('Full Name', 'முழுப் பெயர்')}</p>
                    <p className="font-semibold text-navy-900">{fullName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">Email &amp; Mobile</p>
                    <p className="font-medium text-navy-900">
                      {loginEmail} • {userPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">{tr('Event Name & Date', 'நிகழ்வு & தேதி')}</p>
                    <p className="font-medium text-navy-900">
                      {eventName} ({eventDate})
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">
                      {tr('Event Location & Tamil Nadu District', 'நிகழ்வு இடம் & மாவட்டம்')}
                    </p>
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
                      {tr(
                        'Private Identity Documents & Initial Status',
                        'அடையாள ஆவணங்கள் & ஆரம்ப Status',
                      )}
                    </p>
                    <p className="font-medium text-navy-900">
                      {[
                        aadhaarDoc ? `Aadhaar: ${aadhaarDoc.fileName}` : null,
                        panDoc ? `PAN: ${panDoc.fileName}` : null,
                        photoDoc ? `Photo: ${photoDoc.fileName}` : null,
                      ]
                        .filter(Boolean)
                        .join(' • ') || tr('None uploaded yet', 'எதுவும் இல்லை')}{' '}
                      • {tr('Initial Status:', 'தொடக்க Status:')} <strong>Pending</strong>
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="text-xs text-[#64716D]">{tr('Organisation Type', 'நிறுவன வகை')}</p>
                    <p className="font-semibold text-navy-900">{organisationType}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">
                      {organisationType === 'NGO'
                        ? tr('Trust / NGO Name', 'Trust / NGO பெயர்')
                        : tr('Organisation / Business Name', 'நிறுவனம் / வணிக பெயர்')}
                    </p>
                    <p className="font-semibold text-navy-900">{orgName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">
                      {organisationType === 'NGO'
                        ? tr('Trust / Darpan Registration Number', 'Trust / Darpan Registration எண்')
                        : tr('Business Registration Number', 'நிறுவன Registration எண்')}
                    </p>
                    <p className="font-medium text-navy-900">{registrationNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#64716D]">{tr('Primary User & Login Email', 'பயனர் & Login Email')}</p>
                    <p className="font-medium text-navy-900">
                      {fullName} ({loginEmail})
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">{tr('Address & Tamil Nadu District', 'முகவரி & மாவட்டம்')}</p>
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
                        {tr('Direct Money Donations:', 'நேரடி பண நன்கொடை:')}{' '}
                        <span className={acceptsMoneyDonations ? 'text-[#126B43]' : 'text-[#5B6763]'}>
                          {acceptsMoneyDonations
                            ? tr('Enabled', 'இயக்கப்பட்டது')
                            : tr('Optional (Not Enabled)', 'இயக்கப்படவில்லை (விருப்பம்)')}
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
                              : tr('Not uploaded', 'Upload செய்யப்படவில்லை')}
                          </p>
                        </>
                      ) : (
                        <p className="text-[#64716D]">
                          {tr(
                            'Coordinating Food & Goods donations only. You can enable money donations and add bank/UPI details later from Trust Profile Settings.',
                            'உணவு & பொருள் நன்கொடைகள் மட்டும். தேவைப்பட்டால் பிறகு Trust Profile-ல் Bank/UPI விவரங்களைச் சேர்க்கலாம்.',
                          )}
                        </p>
                      )}
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <p className="text-xs text-[#64716D]">
                      {tr('Document & Initial Status', 'ஆவணம் & ஆரம்ப Status')}
                    </p>
                    <p className="font-medium text-navy-900">
                      {selectedFile
                        ? `${selectedFile.fileName} (${getDocumentTypeLabel(docType, language)})`
                        : tr('None yet (Draft)', 'இன்னும் இல்லை (வரைவு)')}{' '}
                      •{' '}
                      {submitImmediately
                        ? tr(
                            'Will enter Admin Pending Queue immediately',
                            'உடனடியாக Admin Pending வரிசைக்குச் செல்லும்',
                          )
                        : tr(
                            'Saved as PENDING Draft (not yet in Admin queue)',
                            'PENDING வரைவாகச் சேமிக்கப்படும்',
                          )}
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
                {tr('← Back', '← பின்செல்')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#126B43] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] disabled:opacity-60"
              >
                {submitting
                  ? tr('Creating Account...', 'கணக்கு உருவாக்கப்படுகிறது...')
                  : tr('Create Account', 'கணக்கை உருவாக்குக')}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
