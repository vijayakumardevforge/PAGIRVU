import { trText } from '../context/LanguageContext';

export const REGEX_PATTERNS = {
  // At least 5 chars total, >= 3 letters, no 5 identical repeated characters
  organisationName:
    /^(?=(?:.*[A-Za-z]){3,})(?!.*(.)\1{4,})[A-Za-z0-9][A-Za-z0-9\s.,'&()/\u2013\u2014-]{4,149}$/,
  // 6–40 chars, at least 4 digits, alphanumeric plus / . - space, not all identical chars
  registrationNumber:
    /^(?=(?:.*\d){4,})(?!^(.)\1+$)[A-Za-z0-9][A-Za-z0-9/.\s-]{5,39}$/,
  // Multi-word address: >= 10 chars, >= 5 letters, contains whitespace separator, no 5 repeated chars
  addressOrLocation:
    /^(?=(?:.*[A-Za-z]){5,})(?!.*(.)\1{4,})(?=.*\s)[A-Za-z0-9\s.,#/&()'":\u2013\u2014-]{10,500}$/,
  // Human name: 2–150 chars, Unicode letters (including Tamil) + spaces/.'-, >= 2 letters, no 4 repeated chars
  personName:
    /^(?=(?:.*\p{L}){2,})(?!.*(.)\1{3,})\p{L}[\p{L}\s.'-]{1,149}$/u,
  // Event name: 4–150 chars, >= 3 letters, no 5 repeated chars
  eventName:
    /^(?=(?:.*[A-Za-z]){3,})(?!.*(.)\1{4,})[A-Za-z0-9][A-Za-z0-9\s.,'&()/\u2013\u2014-]{3,149}$/,
  email: /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/,
  // Matches backend PhoneNumberValidator: + optional, 10-18 chars, 10-15 digits
  phoneSyntax: /^\+?[0-9\s-]{10,18}$/,
  // Matches backend NgoPaymentDetailsRequest
  bankAccountNumber: /^[0-9]{6,22}$/,
  ifscCode: /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/,
  upiId: /^[A-Za-z0-9._-]{2,100}@[A-Za-z0-9]{2,50}$/,
  bankOrBranchName: /^(?=(?:.*[A-Za-z]){2,})[A-Za-z0-9][A-Za-z0-9\s.,'&()/-]{2,149}$/,
  customDocLabel: /^(?=(?:.*[A-Za-z]){3,})[A-Za-z0-9][A-Za-z0-9\s.,'&()/-]{3,120}$/,
} as const;

export function validateOrganisationName(value: string, isNgo: boolean): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText(
      `${isNgo ? 'Trust / NGO' : 'Organisation / Business'} name is required.`,
      `${isNgo ? 'Trust / NGO' : 'நிறுவனம் / வணிக'} பெயர் அவசியம்.`,
    );
  }
  if (!REGEX_PATTERNS.organisationName.test(trimmed)) {
    return trText(
      `Enter a valid ${isNgo ? 'Trust / NGO' : 'Organisation / Business'} name (5–150 characters with letters, e.g., ${
        isNgo ? 'Annai Charitable Trust' : 'Sri Annapoorna Caterers'
      }).`,
      `சரியான ${isNgo ? 'Trust / NGO' : 'நிறுவனம்'} பெயரை உள்ளிடவும் (5–150 எழுத்துகள், எ.கா: ${
        isNgo ? 'Annai Charitable Trust' : 'Sri Annapoorna Caterers'
      }).`,
    );
  }
  return null;
}

export function validateRegistrationNumber(value: string, isNgo: boolean): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText(
      `${
        isNgo
          ? 'Trust Deed / Society / NGO Darpan Number'
          : 'Company / Udyam / FSSAI Registration Number'
      } is required.`,
      `${
        isNgo
          ? 'Trust / Society / NGO Darpan எண்'
          : 'Company / UDYAM / FSSAI Registration எண்'
      } அவசியம்.`,
    );
  }
  if (!REGEX_PATTERNS.registrationNumber.test(trimmed)) {
    return isNgo
      ? trText(
          'Enter a valid Trust / Society / NGO Darpan Number (6–40 characters with at least 4 digits, e.g., TN/2021/0045218).',
          'சரியான Trust / Society / NGO Darpan எண்ணை உள்ளிடவும் (6–40 எழுத்துகள், குறைந்தது 4 எண்கள், எ.கா: TN/2021/0045218).',
        )
      : trText(
          'Enter a valid Registration Number (6–40 characters with at least 4 digits, e.g., UDYAM-TN-02-001122 or FSSAI-TN-12419002001451).',
          'சரியான Registration எண்ணை உள்ளிடவும் (6–40 எழுத்துகள், குறைந்தது 4 எண்கள், எ.கா: UDYAM-TN-02-001122).',
        );
  }
  return null;
}

export function validateAddressOrLocation(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText(`${label} is required.`, `${label} அவசியம்.`);
  }
  if (!REGEX_PATTERNS.addressOrLocation.test(trimmed)) {
    return trText(
      `Enter a complete ${label} (at least 10 characters with street/area details, e.g., 15 GST Road, Tambaram, Chennai 600045).`,
      `முழுமையான ${label} உள்ளிடவும் (தெரு, பகுதி, PIN Code உடன் குறைந்தது 10 எழுத்துகள்).`,
    );
  }
  return null;
}

export function validatePersonName(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText(`${label} is required.`, `${label} அவசியம்.`);
  }
  if (!REGEX_PATTERNS.personName.test(trimmed)) {
    return trText(
      `Enter a valid ${label} (letters only, at least 2 characters, e.g., Selvamani D.).`,
      `சரியான ${label} உள்ளிடவும் (குறைந்தது 2 எழுத்துகள் மட்டும்).`,
    );
  }
  return null;
}

export function validatePasswordStrength(value: string, label = 'Password'): string | null {
  if (!value || value.trim().length === 0) {
    return trText(
      `${label} cannot be blank or spaces only.`,
      `${label} காலியாக இருக்கக் கூடாது.`,
    );
  }
  if (value.trim().length < 8 || value.length < 8) {
    return trText(
      `${label} must be at least 8 non-space characters long.`,
      `${label} குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.`,
    );
  }
  if (!/[A-Z]/.test(value) || !/[^A-Za-z0-9\s]/.test(value)) {
    return trText(
      `${label} must include at least 1 uppercase letter (A-Z) and 1 special character (e.g. @, #, $, !).`,
      `${label}-ல் குறைந்தது 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (எ.கா: @, #, $, !) இருக்க வேண்டும்.`,
    );
  }
  return null;
}

export function validateEventName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText('Event Name is required.', 'நிகழ்வின் பெயர் அவசியம்.');
  }
  if (!REGEX_PATTERNS.eventName.test(trimmed)) {
    return trText(
      'Enter a valid Event Name (at least 4 characters, e.g., Family Wedding Reception).',
      'சரியான நிகழ்வின் பெயரை உள்ளிடவும் (குறைந்தது 4 எழுத்துகள்).',
    );
  }
  return null;
}

export function validateEmailFormat(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText(`${label} is required.`, `${label} அவசியம்.`);
  }
  if (!REGEX_PATTERNS.email.test(trimmed)) {
    return trText(
      `Enter a valid ${label} (e.g., name@organisation.org).`,
      `சரியான ${label} உள்ளிடவும் (எ.கா: name@organisation.org).`,
    );
  }
  return null;
}

export function validatePhoneFormat(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return trText(`${label} is required.`, `${label} அவசியம்.`);
  }
  const digits = trimmed.replace(/\D/g, '');
  if (
    !REGEX_PATTERNS.phoneSyntax.test(trimmed) ||
    digits.length < 10 ||
    digits.length > 15 ||
    /^(\d)\1+$/.test(digits)
  ) {
    return trText(
      `Enter a valid ${label} (10–15 digits, e.g., +91 98400 11220).`,
      `சரியான ${label} உள்ளிடவும் (10–15 எண்கள், எ.கா: +91 98400 11220).`,
    );
  }
  return null;
}

export interface TrustPaymentValidationInput {
  bankName: string;
  branchName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  officialDonationInstructions: string;
}

export type TrustPaymentFieldKey = keyof TrustPaymentValidationInput;

export function getTrustPaymentFieldErrors(
  values: TrustPaymentValidationInput,
): Partial<Record<TrustPaymentFieldKey, string>> {
  const errors: Partial<Record<TrustPaymentFieldKey, string>> = {};
  if (!REGEX_PATTERNS.bankOrBranchName.test(values.bankName.trim())) {
    errors.bankName = trText(
      'Enter a valid Bank Name (at least 3 characters, e.g., Canara Bank).',
      'சரியான Bank பெயரை உள்ளிடவும் (குறைந்தது 3 எழுத்துகள்).',
    );
  }
  if (!REGEX_PATTERNS.bankOrBranchName.test(values.branchName.trim())) {
    errors.branchName = trText(
      'Enter a valid Branch Name (at least 3 characters, e.g., Tambaram).',
      'சரியான Branch பெயரை உள்ளிடவும் (குறைந்தது 3 எழுத்துகள்).',
    );
  }
  if (!REGEX_PATTERNS.bankOrBranchName.test(values.accountHolderName.trim())) {
    errors.accountHolderName = trText(
      'Enter a valid Account Holder Name (at least 3 characters, e.g., Annai Charitable Trust).',
      'சரியான Account Holder பெயரை உள்ளிடவும் (குறைந்தது 3 எழுத்துகள்).',
    );
  }
  if (!REGEX_PATTERNS.bankAccountNumber.test(values.accountNumber.trim())) {
    errors.accountNumber = trText(
      'Account Number must contain 6 to 22 digits only.',
      'Account Number 6 முதல் 22 எண்கள் மட்டுமே இருக்க வேண்டும்.',
    );
  }
  if (!REGEX_PATTERNS.ifscCode.test(values.ifscCode.trim())) {
    errors.ifscCode = trText(
      'Enter a valid 11-character IFSC Code (e.g., CNRB0000945).',
      'சரியான 11-எழுத்து IFSC Code உள்ளிடவும் (எ.கா: CNRB0000945).',
    );
  }
  if (!REGEX_PATTERNS.upiId.test(values.upiId.trim())) {
    errors.upiId = trText(
      'Enter a valid UPI ID (for example: trustname@cnrb).',
      'சரியான UPI ID உள்ளிடவும் (எ.கா: trustname@cnrb).',
    );
  }
  if (values.officialDonationInstructions.trim().length < 8) {
    errors.officialDonationInstructions = trText(
      'Enter clear Donation Payment Instructions (at least 8 characters).',
      'தெளிவான பண நன்கொடை வழிமுறைகளை உள்ளிடவும் (குறைந்தது 8 எழுத்துகள்).',
    );
  }
  return errors;
}

export function validateTrustPaymentDetails(values: TrustPaymentValidationInput): string | null {
  const errors = getTrustPaymentFieldErrors(values);
  return Object.values(errors)[0] ?? null;
}

export function scrollToFirstInvalidField(): void {
  if (typeof document === 'undefined') return;
  window.requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus({ preventScroll: true });
    }
  });
}
