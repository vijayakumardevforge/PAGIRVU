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

export const FOOD_UNITS: FoodUnit[] = ['SERVINGS', 'KG', 'LITRES', 'PACKETS', 'PLATES'];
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

export const MEAL_CATEGORIES: { value: MealCategory; label: string }[] = [
  { value: 'BREAKFAST', label: 'Breakfast' },
  { value: 'LUNCH', label: 'Lunch' },
  { value: 'DINNER', label: 'Dinner' },
  { value: 'SNACKS', label: 'Snacks' },
  { value: 'ALL_MEALS', label: 'All Meals / Mixed' },
];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  ORG_REGISTRATION: 'Organisation Registration Certificate',
  TRUST_NGO_REGISTRATION: 'Trust / NGO Registration (12A / 80G / Darpan)',
  FSSAI_LICENSE: 'FSSAI Food Safety License / Registration',
  OTHER: 'Other Supporting Document',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  MANAGER_OWNER: 'Manager / Owner',
  ADMIN: 'Admin',
  PROVIDER: 'Donor / Provider',
  NGO: 'Trust / NGO',
};

export function areUnitsCompatible(a: QuantityUnit, b: QuantityUnit): boolean {
  return a === b;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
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
