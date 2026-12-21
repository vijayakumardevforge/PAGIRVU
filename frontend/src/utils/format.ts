import {
  DocumentType,
  FoodDonation,
  FoodDonationRequest,
  FoodHandoverConfirmation,
  FoodUnit,
  GoodsCategory,
  GoodsDonation,
  GoodsDonationRequest,
  GoodsHandoverConfirmation,
  GoodsUnit,
  MealCategory,
  QuantityUnit,
  UserRole,
} from '../types';
import { getServerNow } from './serverTime';
import { AppLanguage, getAppLanguage } from '../context/LanguageContext';

export const FOOD_UNITS: FoodUnit[] = ['SERVINGS'];
export const GOODS_UNITS: GoodsUnit[] = ['PIECES', 'BOXES', 'SETS', 'KG'];

export const GOODS_CATEGORIES: { value: GoodsCategory; label: string }[] = [
  { value: 'CLOTHES', label: 'Clothes' },
  { value: 'BLANKETS', label: 'Blankets' },
  { value: 'BOOKS', label: 'Books' },
  { value: 'STATIONERY', label: 'Stationery' },
  { value: 'TOYS', label: 'Toys' },
  { value: 'HOUSEHOLD_ESSENTIALS', label: 'Household Essentials' },
  { value: 'OTHER', label: 'Other Useful Items' },
];

const GOODS_CATEGORIES_TA: Record<GoodsCategory, string> = {
  CLOTHES: 'ஆடைகள் (Clothes)',
  BLANKETS: 'போர்வைகள் (Blankets)',
  BOOKS: 'புத்தகங்கள் (Books)',
  STATIONERY: 'எழுதுபொருட்கள் (Stationery)',
  TOYS: 'விளையாட்டுப் பொருட்கள் (Toys)',
  HOUSEHOLD_ESSENTIALS: 'வீட்டு அத்தியாவசியப் பொருட்கள்',
  OTHER: 'பிற பயனுள்ள பொருட்கள்',
};

export function getGoodsCategories(lang: AppLanguage = getAppLanguage()): { value: GoodsCategory; label: string }[] {
  if (lang !== 'ta') return GOODS_CATEGORIES;
  return GOODS_CATEGORIES.map((item) => ({
    value: item.value,
    label: GOODS_CATEGORIES_TA[item.value] ?? item.label,
  }));
}

export function formatGoodsCategoryLabel(category?: string | null, lang: AppLanguage = getAppLanguage()): string {
  if (!category) return '—';
  const match = GOODS_CATEGORIES.find((c) => c.value === category);
  if (lang === 'ta') {
    return GOODS_CATEGORIES_TA[category as GoodsCategory] ?? match?.label ?? formatEnumLabel(category);
  }
  return match?.label ?? formatEnumLabel(category);
}

export const MEAL_CATEGORIES: { value: MealCategory; label: string }[] = [
  { value: 'BREAKFAST', label: 'Breakfast' },
  { value: 'LUNCH', label: 'Lunch' },
  { value: 'DINNER', label: 'Dinner' },
  { value: 'SNACKS', label: 'Snacks' },
  { value: 'ALL_MEALS', label: 'All Meals / Mixed' },
];

const MEAL_CATEGORIES_TA: Record<MealCategory, string> = {
  BREAKFAST: 'காலை உணவு (Breakfast)',
  LUNCH: 'மதிய உணவு (Lunch)',
  DINNER: 'இரவு உணவு (Dinner)',
  SNACKS: 'சிற்றுண்டி (Snacks)',
  ALL_MEALS: 'அனைத்து உணவுகளும் / கலவை',
};

export function getMealCategories(lang: AppLanguage = getAppLanguage()): { value: MealCategory; label: string }[] {
  if (lang !== 'ta') return MEAL_CATEGORIES;
  return MEAL_CATEGORIES.map((item) => ({
    value: item.value,
    label: MEAL_CATEGORIES_TA[item.value] ?? item.label,
  }));
}

export function formatMealCategoryLabel(category?: string | null, lang: AppLanguage = getAppLanguage()): string {
  if (!category) return '—';
  const match = MEAL_CATEGORIES.find((c) => c.value === category);
  if (lang === 'ta') {
    return MEAL_CATEGORIES_TA[category as MealCategory] ?? match?.label ?? formatEnumLabel(category);
  }
  return match?.label ?? formatEnumLabel(category);
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  ORG_REGISTRATION: 'Organisation Registration Certificate',
  TRUST_NGO_REGISTRATION: 'Trust / NGO Registration (12A / 80G / Darpan)',
  FSSAI_LICENSE: 'FSSAI Food Safety License / Registration',
  AADHAAR_CARD: 'Aadhaar Card (Identity Verification)',
  PAN_CARD: 'PAN Card (Optional)',
  PROFILE_PHOTO: 'Recent Photograph / Profile Photo',
  OTHER: 'Other Supporting Document',
};

const DOCUMENT_TYPE_LABELS_TA: Record<DocumentType, string> = {
  ORG_REGISTRATION: 'நிறுவன Registration சான்றிதழ்',
  TRUST_NGO_REGISTRATION: 'Trust / NGO Registration (12A / 80G / Darpan)',
  FSSAI_LICENSE: 'FSSAI உணவு பாதுகாப்பு License / Registration',
  AADHAAR_CARD: 'Aadhaar Card (அடையாளச் சரிபார்ப்பு)',
  PAN_CARD: 'PAN Card (விருப்பத்திற்குரியது)',
  PROFILE_PHOTO: 'சமீபத்திய புகைப்படம் / Profile Photo',
  OTHER: 'பிற ஆதார ஆவணம்',
};

export function getDocumentTypeLabel(docType: DocumentType, lang: AppLanguage = getAppLanguage()): string {
  return lang === 'ta' ? (DOCUMENT_TYPE_LABELS_TA[docType] ?? DOCUMENT_TYPE_LABELS[docType]) : DOCUMENT_TYPE_LABELS[docType];
}

export function getVerificationStatusLabel(
  status: string,
  isIndividualOrganizer?: boolean | null,
  lang: AppLanguage = getAppLanguage(),
): string {
  if (lang === 'ta') {
    switch (status) {
      case 'PENDING':
        return 'நிலுவையில்';
      case 'UNDER_REVIEW':
        return 'ஆய்வில்';
      case 'APPROVED':
        return isIndividualOrganizer ? 'சரிபார்க்கப்பட்டது' : 'அனுமதிக்கப்பட்டது';
      case 'REJECTED':
        return 'நிராகரிக்கப்பட்டது';
      default:
        return status.replace(/_/g, ' ');
    }
  }
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'UNDER_REVIEW':
      return 'Under Review';
    case 'APPROVED':
      return isIndividualOrganizer ? 'Verified' : 'Approved';
    case 'REJECTED':
      return 'Rejected';
    default:
      return status.replace(/_/g, ' ');
  }
}

export const ROLE_LABELS: Record<UserRole, string> = {
  MANAGER_OWNER: 'Manager / Owner',
  ADMIN: 'Admin',
  PROVIDER: 'Donor / Provider',
  NGO: 'Trust / NGO',
};

export function getRoleLabel(role: UserRole, lang: AppLanguage = getAppLanguage()): string {
  if (lang !== 'ta') return ROLE_LABELS[role];
  switch (role) {
    case 'MANAGER_OWNER':
      return 'Manager / Owner';
    case 'ADMIN':
      return 'Admin';
    case 'PROVIDER':
      return 'Donor / Provider';
    case 'NGO':
      return 'Trust / NGO';
    default:
      return ROLE_LABELS[role];
  }
}

export function areUnitsCompatible(a: QuantityUnit, b: QuantityUnit): boolean {
  return a === b;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateInputValue(input?: Date | string | null): string {
  if (typeof input === 'string') {
    const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(input.trim());
    if (dateMatch && !input.includes('Z')) {
      return dateMatch[1];
    }
  }
  const d = input instanceof Date ? input : input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    return `${fallback.getFullYear()}-${pad2(fallback.getMonth() + 1)}-${pad2(fallback.getDate())}`;
  }
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function toDateTimeInputValue(input?: Date | string | null): string {
  const d =
    input instanceof Date
      ? input
      : input
        ? new Date(input)
        : getServerNow();
  if (Number.isNaN(d.getTime())) {
    if (typeof input === 'string') {
      const localMatch = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(input.trim());
      if (localMatch) return localMatch[1];
    }
    return toDateTimeInputValue(getServerNow());
  }
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const byType = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${byType('year')}-${byType('month')}-${byType('day')}T${byType('hour')}:${byType('minute')}`;
}

export function isFoodExpired(
  offer: Pick<FoodDonation, 'lastConsumptionDatetime' | 'status'>,
  now: Date = getServerNow(),
): boolean {
  if (offer.status === 'EXPIRED') return true;
  if (!offer.lastConsumptionDatetime) return false;
  const deadline = new Date(offer.lastConsumptionDatetime);
  if (Number.isNaN(deadline.getTime())) return false;
  return deadline.getTime() <= now.getTime();
}

export function getEffectiveFoodStatus(
  offer: FoodDonation,
  requests?: FoodDonationRequest[],
  now: Date = getServerNow(),
): FoodDonation['status'] {
  if (offer.status === 'CLOSED') return 'CLOSED';
  if (isFoodExpired(offer, now)) return 'EXPIRED';
  if (typeof offer.remainingServings === 'number') {
    if (offer.remainingServings <= 0) return 'FULLY_ALLOCATED';
    if (offer.remainingServings < offer.totalQuantity) return 'PARTIALLY_ALLOCATED';
    return 'AVAILABLE';
  }
  if (requests) {
    const allocated = getFoodAllocatedQuantity(offer.id, requests);
    if (allocated <= 0) return 'AVAILABLE';
    if (allocated >= offer.totalQuantity) return 'FULLY_ALLOCATED';
    return 'PARTIALLY_ALLOCATED';
  }
  return offer.status;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  const d = dateOnlyMatch
    ? new Date(Date.UTC(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]), 12, 0))
    : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrency(amount: number | null | undefined, currency = 'INR'): string {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatEnumLabel(value: string | null | undefined): string {
  if (!value) return '—';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getFoodAllocatedQuantity(
  offerId: string,
  requests: FoodDonationRequest[],
): number {
  return requests
    .filter((r) => r.foodDonationId === offerId && r.status === 'ACCEPTED')
    .reduce((sum, r) => sum + (r.agreedQuantity ?? 0), 0);
}

export function getFoodRemainingQuantity(
  offer: FoodDonation,
  requests: FoodDonationRequest[],
): number {
  if (typeof offer.remainingServings === 'number') {
    return Math.max(0, offer.remainingServings);
  }
  return Math.max(0, offer.totalQuantity - getFoodAllocatedQuantity(offer.id, requests));
}

export function getGoodsAllocatedQuantity(
  offerId: string,
  requests: GoodsDonationRequest[],
): number {
  return requests
    .filter((r) => r.goodsDonationId === offerId && r.status === 'ACCEPTED')
    .reduce((sum, r) => sum + (r.agreedQuantity ?? 0), 0);
}

export function getGoodsRemainingQuantity(
  offer: GoodsDonation,
  requests: GoodsDonationRequest[],
): number {
  if (typeof offer.remainingQuantity === 'number') {
    return Math.max(0, offer.remainingQuantity);
  }
  return Math.max(0, offer.totalQuantity - getGoodsAllocatedQuantity(offer.id, requests));
}

export function getFoodSentForRequest(
  requestId: string,
  handovers: FoodHandoverConfirmation[],
): number {
  return handovers
    .filter((h) => h.foodDonationRequestId === requestId)
    .reduce((sum, h) => sum + h.quantitySent, 0);
}

export function getGoodsSentForRequest(
  requestId: string,
  handovers: GoodsHandoverConfirmation[],
): number {
  return handovers
    .filter((h) => h.goodsDonationRequestId === requestId)
    .reduce((sum, h) => sum + h.quantitySent, 0);
}

export type FoodServingArrangementOption = {
  value: FoodDonation['servingArrangement'];
  label: string;
  description: string;
};

export const SERVING_ARRANGEMENT_OPTIONS: ReadonlyArray<FoodServingArrangementOption> = [
  {
    value: 'NGO_WILL_SERVE',
    label: 'Trust/NGO will serve the food',
    description:
      'The donor provides the food, and the trust/NGO handles serving it to beneficiaries.',
  },
  {
    value: 'INDIVIDUALLY_PACKED',
    label: 'Individually packed meals',
    description:
      'The donor provides food in individual meal packages, ready for distribution.',
  },
  {
    value: 'READY_TO_SERVE',
    label: 'Ready-to-serve food',
    description:
      'The food is supplied in containers, and the trust/NGO distributes it directly.',
  },
  {
    value: 'OTHER',
    label: 'Other',
    description: 'Describe the serving arrangement.',
  },
];

const SERVING_ARRANGEMENT_OPTIONS_TA: ReadonlyArray<FoodServingArrangementOption> = [
  {
    value: 'NGO_WILL_SERVE',
    label: 'Trust / NGO உணவு பரிமாறும்',
    description: 'Donor உணவை வழங்குவார்; Trust / NGO பயனாளிகளுக்குப் பரிமாறும்.',
  },
  {
    value: 'INDIVIDUALLY_PACKED',
    label: 'தனித்தனி உணவுப் பொட்டலங்கள் (Packed)',
    description: 'நேரடியாக வழங்கத் தயாரான தனித்தனி உணவுப் பொட்டலங்களாகக் கிடைக்கும்.',
  },
  {
    value: 'READY_TO_SERVE',
    label: 'பரிமாறத் தயார் நிலையில் உள்ள உணவு',
    description: 'உணவு பாத்திரங்களில் வழங்கப்படும்; Trust / NGO நேரடியாக விநியோகிக்கும்.',
  },
  {
    value: 'OTHER',
    label: 'மற்றவை (Other)',
    description: 'பரிமாறும் முறையை விளக்கவும்.',
  },
];

export function getServingArrangementOptions(
  lang: AppLanguage = getAppLanguage(),
): ReadonlyArray<FoodServingArrangementOption> {
  return lang === 'ta' ? SERVING_ARRANGEMENT_OPTIONS_TA : SERVING_ARRANGEMENT_OPTIONS;
}

export function formatServingArrangement(
  arrangement?: FoodDonation['servingArrangement'] | null,
  customDescription?: string | null,
  lang: AppLanguage = getAppLanguage(),
): string {
  if (!arrangement) return '—';
  const options = getServingArrangementOptions(lang);
  const match = options.find((item) => item.value === arrangement);
  if (arrangement === 'OTHER') {
    const trimmed = customDescription?.trim();
    const otherWord = lang === 'ta' ? 'மற்றவை' : 'Other';
    return trimmed ? `${otherWord} — ${trimmed}` : otherWord;
  }
  return match ? match.label : formatEnumLabel(arrangement);
}

export type NumericInputValue = number | '';

export interface NumericInputOptions {
  max?: number;
  allowZero?: boolean;
  integerOnly?: boolean;
}

/**
 * Parses a controlled `<input type="number">` value:
 * - Preserves `''` when cleared so users are never trapped at `0`.
 * - For positive (`min >= 1`) fields (`allowZero = false`), clears standalone `0`
 *   so deleting leading digits of `50` does not strand `0`.
 * - Clamps to `max` while typing so values cannot overflow past field limits.
 */
export function parseNumericInput(
  rawValue: string,
  options: NumericInputOptions = {},
): NumericInputValue {
  const { allowZero = false, max, integerOnly = true } = options;
  const trimmed = rawValue.trim();
  if (trimmed === '') return '';
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return '';
  const normalized = integerOnly ? Math.floor(parsed) : parsed;
  if (normalized === 0 && !allowZero) return '';
  if (max !== undefined && normalized > max) return max;
  return normalized;
}

export function blockInvalidIntegerKeys(e: { key: string; preventDefault: () => void }): void {
  if (e.key === 'e' || e.key === 'E' || e.key === '+' || e.key === '-' || e.key === '.') {
    e.preventDefault();
  }
}

export function formatGoodsCondition(
  condition?: string | null,
  lang: AppLanguage = getAppLanguage(),
): string {
  const isNew = condition?.toUpperCase() === 'NEW';
  if (lang === 'ta') {
    return isNew ? 'புதியது (New)' : 'பயன்படுத்தியது (Used)';
  }
  if (!condition) return 'Used';
  return isNew ? 'New' : 'Used';
}

const QUANTITY_UNIT_TA: Record<string, string> = {
  SERVINGS: 'பரிமாறல்கள் (Servings)',
  PIECES: 'எண்ணிக்கை (Pieces)',
  BOXES: 'பெட்டிகள் (Boxes)',
  SETS: 'தொகுப்புகள் (Sets)',
  KG: 'kg',
};

export function formatQuantityUnit(unit?: string | null, lang: AppLanguage = getAppLanguage()): string {
  if (!unit) return '—';
  const upper = unit.toUpperCase();
  if (lang === 'ta') {
    return QUANTITY_UNIT_TA[upper] ?? unit;
  }
  return unit;
}
