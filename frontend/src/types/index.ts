export type UserRole = 'MANAGER_OWNER' | 'ADMIN' | 'PROVIDER' | 'NGO';

export type OrganisationType = 'PROVIDER' | 'NGO';

export type ProviderClassification = 'REGULAR' | 'EVENT_BASED' | 'BOTH' | 'GOODS_ONLY';

export type VerificationStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export type OrganisationStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export type DocumentType =
  | 'ORG_REGISTRATION'
  | 'TRUST_NGO_REGISTRATION'
  | 'FSSAI_LICENSE'
  | 'AADHAAR_CARD'
  | 'PAN_CARD'
  | 'PROFILE_PHOTO'
  | 'OTHER';

export type DocumentReviewStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUPERSEDED';

export type FoodType = 'SURPLUS' | 'PLANNED';

export type MealCategory =
  | 'BREAKFAST'
  | 'LUNCH'
  | 'DINNER'
  | 'SNACKS'
  | 'ALL_MEALS';

export type FoodUnit = 'SERVINGS' | 'KG' | 'LITRES' | 'PACKETS' | 'PLATES';

export type GoodsUnit = 'PIECES' | 'BOXES' | 'SETS' | 'KG';

export type QuantityUnit = FoodUnit | GoodsUnit;

export type OfferStatus =
  | 'AVAILABLE'
  | 'PARTIALLY_ALLOCATED'
  | 'FULLY_ALLOCATED'
  | 'CLOSED'
  | 'EXPIRED';

export type RequirementStatus =
  | 'OPEN'
  | 'PARTIALLY_FULFILLED'
  | 'FULFILLED'
  | 'CLOSED';

export type RequestInitiator = 'PROVIDER' | 'NGO';

export type RequestStatus =
  | 'PENDING'
  | 'REVISION_PROPOSED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED';

export type HandoverStatus =
  | 'AWAITING_PROVIDER'
  | 'HANDED_OVER'
  | 'RECEIVED'
  | 'PARTIALLY_RECEIVED'
  | 'DISCREPANCY_FLAGGED'
  | 'DISCREPANCY_RESOLVED';

export type GoodsCategory =
  | 'CLOTHES'
  | 'BLANKETS'
  | 'BOOKS'
  | 'STATIONERY'
  | 'TOYS'
  | 'HOUSEHOLD_ESSENTIALS'
  | 'OTHER';

export type GoodsCondition = 'NEW' | 'USED';

export type MoneyStatus = 'REPORTED' | 'CONFIRMED' | 'DISPUTED';

export interface Organisation {
  id: string;
  name: string;
  organisationType: OrganisationType;
  providerClassification: ProviderClassification | null;
  offersFood: boolean;
  offersGoods: boolean;
  registrationNumber: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  contactEmail: string;
  contactPhone: string;
  contactPerson: string;
  acceptsMoneyDonations?: boolean;
  officialDonationInstructions?: string; // NGO official contact/external payment instructions
  bankName?: string;
  branchName?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  upiId?: string;
  upiQrCodeDataUrl?: string;
  upiQrCodeFileName?: string;
  isIndividualOrganizer?: boolean;
  description?: string | null;
  ownerUserId?: string;
  eventOrganizerEmail?: string;
  eventOrganizerPhone?: string;
  eventName?: string;
  eventDate?: string;
  eventLocation?: string;
  identityDeclarationAccepted?: boolean;
  verificationStatus: VerificationStatus;
  organisationStatus: OrganisationStatus;
  submittedForReviewAt: string | null;
  rejectionReason: string | null;
  statusNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  organisationId: string | null;
  fullName: string;
  email: string; // read-only in Phase 1
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  mustChangePassword: boolean;
  demoPasswordHint?: string; // demo-only presentation convenience
  createdAt: string;
  updatedAt: string;
}

export interface VerificationDocument {
  id: string;
  organisationId: string;
  documentType: DocumentType;
  customDocumentLabel?: string;
  originalFileName: string;
  contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSizeBytes: number;
  submittedAt: string;
  reviewStatus: DocumentReviewStatus;
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  mockPreviewSummary: string;
  previewDataUrl?: string;
}

export type ServingArrangement =
  | 'NGO_WILL_SERVE'
  | 'INDIVIDUALLY_PACKED'
  | 'READY_TO_SERVE'
  | 'OTHER';

export interface FoodDonation {
  id: string;
  providerOrganisationId: string;
  foodName: string;
  description: string;
  servingArrangement: ServingArrangement;
  servingArrangementOther?: string;
  foodType: FoodType;
  mealCategory: MealCategory;
  totalQuantity: number;
  remainingServings?: number;
  quantityUnit: FoodUnit;
  estimatedServings: number;
  preparationDatetime: string;
  lastConsumptionDatetime: string;
  availabilityDate: string;
  location: string;
  district?: string;
  latitude?: number | null;
  longitude?: number | null;
  targetNgoId?: string | null;
  allowCrossDistrict?: boolean;
  maxTransportDistanceKm?: number | null;
  deliveryTime: string;
  safetyDeclarationAccepted: boolean;
  imageUrl?: string;
  activeRequestCount?: number;
  status: OfferStatus;
  createdAt: string;
}

export interface FoodRequirement {
  id: string;
  ngoOrganisationId: string;
  title: string;
  mealCategory: MealCategory;
  requiredDate: string;
  requiredQuantity: number;
  quantityUnit: FoodUnit;
  estimatedPeople: number;
  location: string;
  notes: string;
  status: RequirementStatus;
  createdAt: string;
}

export interface FoodDonationRequest {
  id: string;
  foodDonationId: string;
  ngoOrganisationId: string;
  foodRequirementId: string | null;
  initiatedBy: RequestInitiator;
  proposedQuantity: number;
  revisedQuantity: number | null;
  agreedQuantity: number | null;
  decisionNote: string | null;
  status: RequestStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface FoodHandoverConfirmation {
  id: string;
  foodDonationRequestId: string;
  batchLabel: string;
  providerMarkedAt: string | null;
  ngoConfirmedAt: string | null;
  quantitySent: number;
  quantityReceived: number | null;
  conditionNote: string | null;
  discrepancyFlagged: boolean;
  discrepancyResolutionNote: string | null;
  confirmationStatus: HandoverStatus;
  createdAt: string;
}

export interface FoodDistributionRecord {
  id: string;
  foodHandoverConfirmationId: string;
  distributedQuantity: number;
  distributionDate: string;
  beneficiarySummary: string;
  notes: string;
  createdAt: string;
}

export interface GoodsDonation {
  id: string;
  providerOrganisationId: string;
  itemName: string;
  category: GoodsCategory;
  description: string;
  condition: GoodsCondition;
  totalQuantity: number;
  remainingQuantity?: number;
  quantityUnit: GoodsUnit;
  availabilityDate: string;
  location: string;
  district?: string;
  latitude?: number | null;
  longitude?: number | null;
  targetNgoId?: string | null;
  imageUrl?: string;
  activeRequestCount?: number;
  status: OfferStatus;
  createdAt: string;
}

export interface GoodsRequirement {
  id: string;
  ngoOrganisationId: string;
  itemName: string;
  category: GoodsCategory;
  description: string;
  requiredQuantity: number;
  quantityUnit: GoodsUnit;
  requiredByDate: string;
  location: string;
  status: RequirementStatus;
  createdAt: string;
}

export interface GoodsDonationRequest {
  id: string;
  goodsDonationId: string;
  ngoOrganisationId: string;
  goodsRequirementId: string | null;
  initiatedBy: RequestInitiator;
  proposedQuantity: number;
  revisedQuantity: number | null;
  agreedQuantity: number | null;
  decisionNote: string | null;
  status: RequestStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface GoodsHandoverConfirmation {
  id: string;
  goodsDonationRequestId: string;
  batchLabel: string;
  providerMarkedAt: string | null;
  ngoConfirmedAt: string | null;
  quantitySent: number;
  quantityReceived: number | null;
  conditionNote: string | null;
  discrepancyFlagged: boolean;
  discrepancyResolutionNote: string | null;
  confirmationStatus: HandoverStatus;
  createdAt: string;
}

export interface GoodsDistributionRecord {
  id: string;
  goodsHandoverConfirmationId: string;
  distributedQuantity: number;
  distributionDate: string;
  beneficiarySummary: string;
  notes: string;
  createdAt: string;
}

export interface MoneyDonationRecord {
  id: string;
  donorOrganisationId: string;
  ngoOrganisationId: string;
  reportedAmount: number;
  currency: string;
  contributionDate: string;
  referenceNote: string;
  donorNote: string;
  confirmationStatus: MoneyStatus;
  confirmedAmount: number | null;
  ngoNote: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

export interface AuditRecord {
  id: string;
  actorUserId: string | null;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  actionType: string;
  targetType: string;
  targetId: string;
  actionTime: string;
  summary: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  organisationName: string;
  subject: string;
  message: string;
  submittedAt: string;
}

export interface PagirvuDemoState {
  currentUserId: string | null;
  organisations: Organisation[];
  users: User[];
  verificationDocuments: VerificationDocument[];
  foodDonations: FoodDonation[];
  foodRequirements: FoodRequirement[];
  foodDonationRequests: FoodDonationRequest[];
  foodHandovers: FoodHandoverConfirmation[];
  foodDistributions: FoodDistributionRecord[];
  goodsDonations: GoodsDonation[];
  goodsRequirements: GoodsRequirement[];
  goodsDonationRequests: GoodsDonationRequest[];
  goodsHandovers: GoodsHandoverConfirmation[];
  goodsDistributions: GoodsDistributionRecord[];
  moneyDonations: MoneyDonationRecord[];
  auditRecords: AuditRecord[];
  contactSubmissions: ContactSubmission[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
