import {
  AuditRecord,
  ContactSubmission,
  DocumentReviewStatus,
  FoodDistributionRecord,
  FoodDonation,
  FoodDonationRequest,
  FoodHandoverConfirmation,
  FoodRequirement,
  GoodsDistributionRecord,
  GoodsDonation,
  GoodsDonationRequest,
  GoodsHandoverConfirmation,
  GoodsRequirement,
  HandoverStatus,
  MoneyDonationRecord,
  Organisation,
  PagirvuDemoState,
  RequestStatus,
  ServingArrangement,
  User,
  VerificationDocument,
  VerificationStatus,
} from '../../types';

export interface BackendDistrictDto {
  id: string;
  districtName: string;
  districtCode: string;
}

export interface BackendUserDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: 'PROVIDER' | 'NGO' | 'ADMIN' | 'MANAGER_OWNER';
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  createdAt: string;
}

export interface BackendEventDetailsDto {
  id: string;
  organizerName: string;
  email: string;
  phoneNumber: string;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  district: BackendDistrictDto;
}

export interface BackendProviderDto {
  id: string;
  userId: string;
  providerName: string;
  providerClassification: 'REGULAR' | 'EVENT_BASED' | 'BOTH' | 'GOODS_ONLY';
  individualOrganizer: boolean;
  offersFood: boolean;
  offersGoods: boolean;
  registrationNumber: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  district: BackendDistrictDto;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  verificationStatus: 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED';
  rejectionReason: string | null;
  submittedForReviewAt: string | null;
  reviewedAt: string | null;
  eventOrganiserDetails: BackendEventDetailsDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendNgoDto {
  id: string;
  userId: string;
  trustName: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  district: BackendDistrictDto;
  address: string;
  latitude: number | null;
  longitude: number | null;
  registrationDetails: string;
  acceptsMoneyDonations?: boolean;
  verificationStatus: 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED';
  rejectionReason: string | null;
  submittedForReviewAt?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendNgoPaymentDto {
  id: string;
  ngoId: string;
  bankName: string;
  branchName: string;
  accountHolderName: string;
  maskedAccountNumber: string;
  accountNumber?: string;
  ifscCode: string;
  upiId: string;
  hasQrImage: boolean;
  qrOriginalFilename?: string;
  qrDownloadUrl?: string;
  paymentInstructions: string;
  updatedAt: string;
}

export interface BackendDocDto {
  id: string;
  providerId: string | null;
  ngoId: string | null;
  documentType: VerificationDocument['documentType'];
  customDocumentLabel?: string | null;
  originalFilename: string;
  contentType: string;
  fileSizeBytes: number;
  verificationStatus: 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED';
  rejectionReason: string | null;
  reviewedByUserId: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
}

export interface BackendDonationDto {
  id: string;
  providerId: string;
  providerName: string;
  targetNgoId?: string | null;
  donationType: 'FOOD' | 'GOODS';
  title: string;
  description: string;
  district: BackendDistrictDto;
  pickupAddress: string;
  latitude?: number | null;
  longitude?: number | null;
  donationStatus: string;
  activeRequestCount?: number;
  availableUntil?: string | null;
  foodDetails?: {
    id: string;
    foodType: 'SURPLUS' | 'PLANNED';
    mealCategory: FoodDonation['mealCategory'];
    preparationPackagingDescription: string;
    servingMethod: 'TRUST_SERVES' | 'INDIVIDUALLY_PACKED' | 'READY_TO_SERVE' | 'OTHER';
    otherServingDescription?: string | null;
    servingsCount: number;
    remainingServings: number;
    preparationDatetime: string;
    bestBeforeDatetime: string;
    unservedHumanConsumableConfirmed: boolean;
    allowCrossDistrict?: boolean;
    maxTransportDistanceKm?: number | null;
  } | null;
  goodsDetails?: {
    id: string;
    category: GoodsDonation['category'];
    itemCondition: GoodsDonation['condition'];
    totalQuantity: number;
    remainingQuantity: number;
    quantityUnit: GoodsDonation['quantityUnit'];
    availabilityDate: string;
  } | null;
  distanceInfo?: {
    distanceAvailable: boolean;
    approximateDistanceKm?: number | null;
    sameDistrict: boolean;
    providerDistrict: string;
    ngoDistrict: string;
    note: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendRequirementDto {
  id: string;
  ngoId: string;
  donationType: 'FOOD' | 'GOODS';
  title: string;
  mealCategory?: FoodRequirement['mealCategory'] | null;
  goodsCategory?: GoodsRequirement['category'] | null;
  description?: string | null;
  requiredQuantity: number;
  estimatedPeople?: number | null;
  quantityUnit: string;
  requiredDate: string;
  location: string;
  notes?: string | null;
  status: FoodRequirement['status'];
  createdAt: string;
}

export interface BackendRequestDto {
  id: string;
  donationId: string;
  donationType: 'FOOD' | 'GOODS';
  ngoId: string;
  requestedQuantity: number;
  revisedQuantity?: number | null;
  initiatedBy?: 'PROVIDER' | 'NGO' | null;
  requirementId?: string | null;
  requestMessage?: string | null;
  requestStatus: 'PENDING' | 'REVISION_PROPOSED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  requestedAt: string;
  respondedAt?: string | null;
  responseMessage?: string | null;
}

export interface BackendDeliveryDto {
  id: string;
  donationRequestId: string;
  donationType: 'FOOD' | 'GOODS';
  requestedQuantity: number;
  batchLabel?: string | null;
  quantitySent?: number | null;
  quantityReceived?: number | null;
  conditionNote?: string | null;
  discrepancyFlagged: boolean;
  discrepancyResolutionNote?: string | null;
  actualPickupAt?: string | null;
  deliveryCompletedAt?: string | null;
  deliveryStatus: 'SCHEDULED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED';
  updatedAt: string;
}

export interface BackendDistributionDto {
  id: string;
  deliveryId: string;
  donationType: 'FOOD' | 'GOODS';
  distributedQuantity: number;
  distributionDate: string;
  beneficiarySummary: string;
  notes?: string | null;
  createdAt: string;
}

export interface BackendMoneyDto {
  id: string;
  donorProviderId: string;
  ngoId: string;
  reportedAmount: number;
  currency: string;
  contributionDate: string;
  referenceNote: string;
  donorNote?: string | null;
  confirmationStatus: 'REPORTED' | 'CONFIRMED' | 'DISPUTED';
  confirmedAmount?: number | null;
  ngoNote?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
}

export interface BackendAuditDto {
  id: string;
  actorUserId?: string | null;
  actorEmail?: string | null;
  action: string;
  targetEntity: string;
  targetId?: string | null;
  description: string;
  createdAt: string;
}

export interface BackendContactDto {
  id: string;
  name: string;
  email: string;
  organisationName?: string | null;
  subject: string;
  message: string;
  submittedAt: string;
}

export interface BackendWorkspaceSyncDto {
  currentUser: BackendUserDto;
  users: BackendUserDto[];
  providers: BackendProviderDto[];
  ngos: BackendNgoDto[];
  ngoPaymentDetails: BackendNgoPaymentDto[];
  verificationDocuments: BackendDocDto[];
  donations: BackendDonationDto[];
  requirements: BackendRequirementDto[];
  requests: BackendRequestDto[];
  deliveries: BackendDeliveryDto[];
  distributions: BackendDistributionDto[];
  moneyDonations: BackendMoneyDto[];
  auditLogs: BackendAuditDto[];
  contactMessages: BackendContactDto[];
}

export const EMPTY_LIVE_STATE: PagirvuDemoState = {
  currentUserId: null,
  organisations: [],
  users: [],
  verificationDocuments: [],
  foodDonations: [],
  foodRequirements: [],
  foodDonationRequests: [],
  foodHandovers: [],
  foodDistributions: [],
  goodsDonations: [],
  goodsRequirements: [],
  goodsDonationRequests: [],
  goodsHandovers: [],
  goodsDistributions: [],
  moneyDonations: [],
  auditRecords: [],
  contactSubmissions: [],
};

export function mapVerificationStatus(status: string): VerificationStatus {
  if (status === 'VERIFIED' || status === 'APPROVED') return 'APPROVED';
  if (status === 'UNDER_REVIEW') return 'UNDER_REVIEW';
  if (status === 'REJECTED') return 'REJECTED';
  return 'PENDING';
}

export function mapServingArrangement(method: string): ServingArrangement {
  if (method === 'TRUST_SERVES' || method === 'NGO_WILL_SERVE') return 'NGO_WILL_SERVE';
  if (method === 'INDIVIDUALLY_PACKED') return 'INDIVIDUALLY_PACKED';
  if (method === 'READY_TO_SERVE') return 'READY_TO_SERVE';
  return 'OTHER';
}

export function mapServingMethodToBackend(
  arrangement: ServingArrangement,
): 'TRUST_SERVES' | 'INDIVIDUALLY_PACKED' | 'READY_TO_SERVE' | 'OTHER' {
  if (arrangement === 'NGO_WILL_SERVE') return 'TRUST_SERVES';
  return arrangement;
}

function mapDocReviewStatus(status: string): DocumentReviewStatus {
  if (status === 'VERIFIED' || status === 'APPROVED') return 'APPROVED';
  if (status === 'REJECTED') return 'REJECTED';
  return 'PENDING';
}

function mapHandoverStatus(d: BackendDeliveryDto): HandoverStatus {
  if (d.discrepancyFlagged && d.discrepancyResolutionNote) return 'DISCREPANCY_RESOLVED';
  if (d.discrepancyFlagged) return 'DISCREPANCY_FLAGGED';
  if (d.deliveryStatus === 'DELIVERED' || d.deliveryStatus === 'COMPLETED') {
    if (d.quantitySent != null && d.quantityReceived != null && d.quantityReceived < d.quantitySent) {
      return 'PARTIALLY_RECEIVED';
    }
    return 'RECEIVED';
  }
  if (d.deliveryStatus === 'PICKED_UP' || d.deliveryStatus === 'IN_TRANSIT') return 'HANDED_OVER';
  return 'AWAITING_PROVIDER';
}

export function mapWorkspaceToFrontendState(sync: BackendWorkspaceSyncDto): PagirvuDemoState {
  const userById = new Map(sync.users.map((u) => [u.id, u]));
  const paymentByNgoId = new Map(sync.ngoPaymentDetails.map((p) => [p.ngoId, p]));
  const docsByOrgId = new Map<string, BackendDocDto[]>();
  sync.verificationDocuments.forEach((doc) => {
    const orgId = doc.providerId ?? doc.ngoId;
    if (!orgId) return;
    const arr = docsByOrgId.get(orgId) ?? [];
    arr.push(doc);
    docsByOrgId.set(orgId, arr);
  });

  const providerOrgs: Organisation[] = sync.providers.map((p) => {
    const owner = userById.get(p.userId);
    const docs = docsByOrgId.get(p.id) ?? [];
    const accountStatus = owner?.accountStatus ?? 'ACTIVE';
    return {
      id: p.id,
      name: p.providerName,
      organisationType: 'PROVIDER',
      providerClassification: p.providerClassification,
      offersFood: p.offersFood,
      offersGoods: p.offersGoods,
      registrationNumber: p.registrationNumber ?? '',
      address: p.address ?? p.eventOrganiserDetails?.eventLocation ?? '',
      city: p.district.districtName,
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      contactEmail: p.contactEmail ?? owner?.email ?? '',
      contactPhone: p.contactPhone ?? owner?.phoneNumber ?? '',
      contactPerson: p.eventOrganiserDetails?.organizerName ?? owner?.fullName ?? p.providerName,
      isIndividualOrganizer: p.individualOrganizer,
      description: p.description,
      ownerUserId: p.userId,
      eventOrganizerEmail: p.eventOrganiserDetails?.email,
      eventOrganizerPhone: p.eventOrganiserDetails?.phoneNumber,
      eventName: p.eventOrganiserDetails?.eventName,
      eventDate: p.eventOrganiserDetails?.eventDate,
      eventLocation: p.eventOrganiserDetails?.eventLocation,
      identityDeclarationAccepted: p.individualOrganizer ? true : undefined,
      verificationStatus: mapVerificationStatus(p.verificationStatus),
      organisationStatus: accountStatus === 'ACTIVE' ? 'ACTIVE' : accountStatus,
      submittedForReviewAt: p.submittedForReviewAt ?? (docs.length > 0 ? p.createdAt : null),
      rejectionReason: p.rejectionReason,
      statusNote: null,
      verifiedAt: p.reviewedAt,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  });

  const ngoOrgs: Organisation[] = sync.ngos.map((n) => {
    const owner = userById.get(n.userId);
    const pay = paymentByNgoId.get(n.id);
    const docs = docsByOrgId.get(n.id) ?? [];
    const accountStatus = owner?.accountStatus ?? 'ACTIVE';
    return {
      id: n.id,
      name: n.trustName,
      organisationType: 'NGO',
      providerClassification: null,
      offersFood: true,
      offersGoods: true,
      registrationNumber: n.registrationDetails,
      address: n.address,
      city: n.district.districtName,
      latitude: n.latitude ?? null,
      longitude: n.longitude ?? null,
      contactEmail: n.contactEmail,
      contactPhone: n.contactPhone,
      contactPerson: n.contactPerson,
      ownerUserId: n.userId,
      acceptsMoneyDonations: Boolean(n.acceptsMoneyDonations ?? pay),
      officialDonationInstructions: pay?.paymentInstructions,
      bankName: pay?.bankName,
      branchName: pay?.branchName,
      accountHolderName: pay?.accountHolderName,
      accountNumber: pay?.accountNumber ?? pay?.maskedAccountNumber,
      ifscCode: pay?.ifscCode,
      upiId: pay?.upiId,
      upiQrCodeDataUrl: pay?.qrDownloadUrl ?? undefined,
      upiQrCodeFileName: pay?.qrOriginalFilename ?? undefined,
      verificationStatus: mapVerificationStatus(n.verificationStatus),
      organisationStatus: accountStatus === 'ACTIVE' ? 'ACTIVE' : accountStatus,
      submittedForReviewAt:
        n.submittedForReviewAt ??
        (docs.length > 0 ? n.createdAt : n.verificationStatus === 'VERIFIED' ? n.createdAt : null),
      rejectionReason: n.rejectionReason,
      statusNote: null,
      verifiedAt: n.reviewedAt ?? (n.verificationStatus === 'VERIFIED' ? n.updatedAt : null),
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    };
  });

  const organisations = [...providerOrgs, ...ngoOrgs];
  const orgIdByUserId = new Map<string, string>();
  sync.providers.forEach((p) => orgIdByUserId.set(p.userId, p.id));
  sync.ngos.forEach((n) => orgIdByUserId.set(n.userId, n.id));

  const users: User[] = sync.users.map((u) => ({
    id: u.id,
    organisationId: orgIdByUserId.get(u.id) ?? null,
    fullName: u.fullName,
    email: u.email,
    phone: u.phoneNumber,
    role: u.role,
    accountStatus: u.accountStatus,
    mustChangePassword: false,
    createdAt: u.createdAt,
    updatedAt: u.createdAt,
  }));

  const verificationDocuments: VerificationDocument[] = sync.verificationDocuments.map((d) => ({
    id: d.id,
    organisationId: d.providerId ?? d.ngoId ?? '',
    documentType: d.documentType,
    customDocumentLabel: d.customDocumentLabel ?? undefined,
    originalFileName: d.originalFilename,
    contentType:
      d.contentType === 'image/png' || d.contentType === 'image/jpeg'
        ? d.contentType
        : 'application/pdf',
    fileSizeBytes: d.fileSizeBytes,
    submittedAt: d.uploadedAt,
    reviewStatus: mapDocReviewStatus(d.verificationStatus),
    reviewedBy: d.reviewedByUserId,
    reviewNote: d.rejectionReason,
    reviewedAt: d.reviewedAt,
    mockPreviewSummary: 'Protected verification document stored securely for Admin review.',
    previewDataUrl: undefined,
  }));

  const foodReqs = sync.requests.filter((r) => r.donationType === 'FOOD');
  const goodsReqs = sync.requests.filter((r) => r.donationType === 'GOODS');

  const foodDonations: FoodDonation[] = sync.donations
    .filter((d) => d.donationType === 'FOOD' && d.foodDetails)
    .map((d) => {
      const f = d.foodDetails!;
      const allocated = f.servingsCount - f.remainingServings;
      let status: FoodDonation['status'] = 'AVAILABLE';
      if (d.donationStatus === 'CANCELLED') status = 'CLOSED';
      else if (d.donationStatus === 'EXPIRED') status = 'EXPIRED';
      else if (allocated >= f.servingsCount) status = 'FULLY_ALLOCATED';
      else if (allocated > 0) status = 'PARTIALLY_ALLOCATED';
      return {
        id: d.id,
        providerOrganisationId: d.providerId,
        foodName: d.title,
        description: f.preparationPackagingDescription || d.description,
        servingArrangement: mapServingArrangement(f.servingMethod),
        servingArrangementOther: f.otherServingDescription ?? undefined,
        foodType: f.foodType,
        mealCategory: f.mealCategory,
        totalQuantity: f.servingsCount,
        remainingServings: f.remainingServings,
        quantityUnit: 'SERVINGS',
        estimatedServings: f.servingsCount,
        preparationDatetime: f.preparationDatetime,
        lastConsumptionDatetime: f.bestBeforeDatetime,
        availabilityDate: f.preparationDatetime.slice(0, 10),
        location: d.pickupAddress,
        district: d.district.districtName,
        latitude: d.latitude ?? null,
        longitude: d.longitude ?? null,
        targetNgoId: d.targetNgoId ?? null,
        allowCrossDistrict: Boolean(f.allowCrossDistrict),
        maxTransportDistanceKm: f.maxTransportDistanceKm ?? null,
        deliveryTime: d.availableUntil ?? f.bestBeforeDatetime,
        safetyDeclarationAccepted: f.unservedHumanConsumableConfirmed,
        activeRequestCount: d.activeRequestCount ?? 0,
        status,
        createdAt: d.createdAt,
      };
    });

  const goodsDonations: GoodsDonation[] = sync.donations
    .filter((d) => d.donationType === 'GOODS' && d.goodsDetails)
    .map((d) => {
      const g = d.goodsDetails!;
      const allocated = g.totalQuantity - g.remainingQuantity;
      let status: GoodsDonation['status'] = 'AVAILABLE';
      if (d.donationStatus === 'CANCELLED') status = 'CLOSED';
      else if (allocated >= g.totalQuantity) status = 'FULLY_ALLOCATED';
      else if (allocated > 0) status = 'PARTIALLY_ALLOCATED';
      return {
        id: d.id,
        providerOrganisationId: d.providerId,
        itemName: d.title,
        category: g.category,
        description: d.description,
        condition: g.itemCondition === 'NEW' ? 'NEW' : 'USED',
        totalQuantity: g.totalQuantity,
        remainingQuantity: g.remainingQuantity,
        quantityUnit: g.quantityUnit,
        availabilityDate: g.availabilityDate,
        location: d.pickupAddress,
        district: d.district?.districtName,
        targetNgoId: d.targetNgoId ?? null,
        activeRequestCount: d.activeRequestCount ?? 0,
        status,
        createdAt: d.createdAt,
      };
    });

  const foodRequirements: FoodRequirement[] = sync.requirements
    .filter((r) => r.donationType === 'FOOD')
    .map((r) => ({
      id: r.id,
      ngoOrganisationId: r.ngoId,
      title: r.title,
      mealCategory: r.mealCategory ?? 'LUNCH',
      requiredDate: r.requiredDate,
      requiredQuantity: r.requiredQuantity,
      quantityUnit: 'SERVINGS',
      estimatedPeople: r.estimatedPeople ?? r.requiredQuantity,
      location: r.location,
      notes: r.notes ?? '',
      status: r.status,
      createdAt: r.createdAt,
    }));

  const goodsRequirements: GoodsRequirement[] = sync.requirements
    .filter((r) => r.donationType === 'GOODS')
    .map((r) => ({
      id: r.id,
      ngoOrganisationId: r.ngoId,
      itemName: r.title,
      category: r.goodsCategory ?? 'OTHER',
      description: r.description ?? r.title,
      requiredQuantity: r.requiredQuantity,
      quantityUnit: (r.quantityUnit as GoodsRequirement['quantityUnit']) || 'PIECES',
      requiredByDate: r.requiredDate,
      location: r.location,
      status: r.status,
      createdAt: r.createdAt,
    }));

  const mapReqStatus = (s: BackendRequestDto['requestStatus']): RequestStatus =>
    s === 'COMPLETED' ? 'ACCEPTED' : s;

  const foodDonationRequests: FoodDonationRequest[] = foodReqs.map((r) => ({
    id: r.id,
    foodDonationId: r.donationId,
    ngoOrganisationId: r.ngoId,
    foodRequirementId: r.requirementId ?? null,
    initiatedBy: r.initiatedBy === 'PROVIDER' ? 'PROVIDER' : 'NGO',
    proposedQuantity: r.requestedQuantity,
    revisedQuantity: r.revisedQuantity ?? null,
    agreedQuantity: r.requestStatus === 'ACCEPTED' || r.requestStatus === 'COMPLETED' ? r.requestedQuantity : null,
    decisionNote: r.responseMessage ?? r.requestMessage ?? null,
    status: mapReqStatus(r.requestStatus),
    createdAt: r.requestedAt,
    respondedAt: r.respondedAt ?? null,
  }));

  const goodsDonationRequests: GoodsDonationRequest[] = goodsReqs.map((r) => ({
    id: r.id,
    goodsDonationId: r.donationId,
    ngoOrganisationId: r.ngoId,
    goodsRequirementId: r.requirementId ?? null,
    initiatedBy: r.initiatedBy === 'PROVIDER' ? 'PROVIDER' : 'NGO',
    proposedQuantity: r.requestedQuantity,
    revisedQuantity: r.revisedQuantity ?? null,
    agreedQuantity: r.requestStatus === 'ACCEPTED' || r.requestStatus === 'COMPLETED' ? r.requestedQuantity : null,
    decisionNote: r.responseMessage ?? r.requestMessage ?? null,
    status: mapReqStatus(r.requestStatus),
    createdAt: r.requestedAt,
    respondedAt: r.respondedAt ?? null,
  }));

  const foodHandovers: FoodHandoverConfirmation[] = sync.deliveries
    .filter(
      (d) =>
        d.donationType === 'FOOD' &&
        d.deliveryStatus !== 'CANCELLED' &&
        (d.quantitySent != null || d.deliveryStatus !== 'SCHEDULED'),
    )
    .map((d) => ({
      id: d.id,
      foodDonationRequestId: d.donationRequestId,
      batchLabel: d.batchLabel ?? 'Handover #1',
      providerMarkedAt: d.actualPickupAt ?? d.updatedAt,
      ngoConfirmedAt: d.deliveryCompletedAt ?? null,
      quantitySent: d.quantitySent ?? d.requestedQuantity,
      quantityReceived: d.quantityReceived ?? null,
      conditionNote: d.conditionNote ?? null,
      discrepancyFlagged: d.discrepancyFlagged,
      discrepancyResolutionNote: d.discrepancyResolutionNote ?? null,
      confirmationStatus: mapHandoverStatus(d),
      createdAt: d.updatedAt,
    }));

  const goodsHandovers: GoodsHandoverConfirmation[] = sync.deliveries
    .filter(
      (d) =>
        d.donationType === 'GOODS' &&
        d.deliveryStatus !== 'CANCELLED' &&
        (d.quantitySent != null || d.deliveryStatus !== 'SCHEDULED'),
    )
    .map((d) => ({
      id: d.id,
      goodsDonationRequestId: d.donationRequestId,
      batchLabel: d.batchLabel ?? 'Handover #1',
      providerMarkedAt: d.actualPickupAt ?? d.updatedAt,
      ngoConfirmedAt: d.deliveryCompletedAt ?? null,
      quantitySent: d.quantitySent ?? d.requestedQuantity,
      quantityReceived: d.quantityReceived ?? null,
      conditionNote: d.conditionNote ?? null,
      discrepancyFlagged: d.discrepancyFlagged,
      discrepancyResolutionNote: d.discrepancyResolutionNote ?? null,
      confirmationStatus: mapHandoverStatus(d),
      createdAt: d.updatedAt,
    }));

  const foodDistributions: FoodDistributionRecord[] = sync.distributions
    .filter((d) => d.donationType === 'FOOD')
    .map((d) => ({
      id: d.id,
      foodHandoverConfirmationId: d.deliveryId,
      distributedQuantity: d.distributedQuantity,
      distributionDate: d.distributionDate,
      beneficiarySummary: d.beneficiarySummary,
      notes: d.notes ?? '',
      createdAt: d.createdAt,
    }));

  const goodsDistributions: GoodsDistributionRecord[] = sync.distributions
    .filter((d) => d.donationType === 'GOODS')
    .map((d) => ({
      id: d.id,
      goodsHandoverConfirmationId: d.deliveryId,
      distributedQuantity: d.distributedQuantity,
      distributionDate: d.distributionDate,
      beneficiarySummary: d.beneficiarySummary,
      notes: d.notes ?? '',
      createdAt: d.createdAt,
    }));

  const moneyDonations: MoneyDonationRecord[] = sync.moneyDonations.map((m) => ({
    id: m.id,
    donorOrganisationId: m.donorProviderId,
    ngoOrganisationId: m.ngoId,
    reportedAmount: Number(m.reportedAmount),
    currency: m.currency,
    contributionDate: m.contributionDate,
    referenceNote: m.referenceNote,
    donorNote: m.donorNote ?? '',
    confirmationStatus: m.confirmationStatus,
    confirmedAmount: m.confirmedAmount != null ? Number(m.confirmedAmount) : null,
    ngoNote: m.ngoNote ?? null,
    createdAt: m.createdAt,
    confirmedAt: m.confirmedAt ?? null,
  }));

  const auditRecords: AuditRecord[] = sync.auditLogs.map((a) => {
    const actor = a.actorUserId ? userById.get(a.actorUserId) : undefined;
    return {
      id: a.id,
      actorUserId: a.actorUserId ?? null,
      actorName: actor?.fullName ?? a.actorEmail ?? 'Pagirvu System',
      actorRole: actor?.role ?? 'SYSTEM',
      actionType: a.action,
      targetType: a.targetEntity,
      targetId: a.targetId ?? '',
      actionTime: a.createdAt,
      summary: a.description,
    };
  });

  const contactSubmissions: ContactSubmission[] = sync.contactMessages.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    organisationName: c.organisationName ?? '',
    subject: c.subject,
    message: c.message,
    submittedAt: c.submittedAt,
  }));

  return {
    currentUserId: sync.currentUser.id,
    organisations,
    users,
    verificationDocuments,
    foodDonations,
    foodRequirements,
    foodDonationRequests,
    foodHandovers,
    foodDistributions,
    goodsDonations,
    goodsRequirements,
    goodsDonationRequests,
    goodsHandovers,
    goodsDistributions,
    moneyDonations,
    auditRecords,
    contactSubmissions,
  };
}
