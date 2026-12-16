import {
  AccountStatus,
  AuditRecord,
  DocumentType,
  FoodDonation,
  FoodUnit,
  GoodsCategory,
  GoodsCondition,
  GoodsUnit,
  MealCategory,
  MoneyStatus,
  OrganisationStatus,
  OrganisationType,
  PagirvuDemoState,
  ProviderClassification,
  ServingArrangement,
  UserRole,
} from '../../types';
import {
  areUnitsCompatible,
  getFoodAllocatedQuantity,
  getFoodRemainingQuantity,
  getFoodSentForRequest,
  getGoodsRemainingQuantity,
  getGoodsSentForRequest,
  isFoodExpired,
} from '../../utils/format';

export interface ServiceResult {
  nextState: PagirvuDemoState;
  message: string;
}

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function appendAudit(
  state: PagirvuDemoState,
  actorUserId: string | null,
  actionType: string,
  targetType: string,
  targetId: string,
  summary: string,
): AuditRecord[] {
  const actor = state.users.find((u) => u.id === actorUserId);
  const record: AuditRecord = {
    id: uid('aud'),
    actorUserId,
    actorName: actor?.fullName ?? 'Pagirvu System',
    actorRole: actor?.role ?? 'SYSTEM',
    actionType,
    targetType,
    targetId,
    actionTime: nowIso(),
    summary,
  };
  return [record, ...state.auditRecords];
}

function recomputeFoodOfferStatus(
  offer: FoodDonation,
  requests: PagirvuDemoState['foodDonationRequests'],
): FoodDonation['status'] {
  if (offer.status === 'CLOSED') return 'CLOSED';
  if (isFoodExpired(offer)) return 'EXPIRED';
  const allocated = requests
    .filter((r) => r.foodDonationId === offer.id && r.status === 'ACCEPTED')
    .reduce((sum, r) => sum + (r.agreedQuantity ?? 0), 0);
  if (allocated <= 0) return 'AVAILABLE';
  if (allocated >= offer.totalQuantity) return 'FULLY_ALLOCATED';
  return 'PARTIALLY_ALLOCATED';
}

export function normalizeExpiredFoodState(state: PagirvuDemoState): PagirvuDemoState {
  let changed = false;
  const nextFood = state.foodDonations.map((offer) => {
    if (offer.status !== 'CLOSED' && offer.status !== 'EXPIRED' && isFoodExpired(offer)) {
      changed = true;
      return { ...offer, status: 'EXPIRED' as const };
    }
    return offer;
  });
  return changed ? { ...state, foodDonations: nextFood } : state;
}

function recomputeGoodsOfferStatus(
  offer: PagirvuDemoState['goodsDonations'][number],
  requests: PagirvuDemoState['goodsDonationRequests'],
): PagirvuDemoState['goodsDonations'][number]['status'] {
  if (offer.status === 'CLOSED' || offer.status === 'EXPIRED') return offer.status;
  const allocated = requests
    .filter((r) => r.goodsDonationId === offer.id && r.status === 'ACCEPTED')
    .reduce((sum, r) => sum + (r.agreedQuantity ?? 0), 0);
  if (allocated <= 0) return 'AVAILABLE';
  if (allocated >= offer.totalQuantity) return 'FULLY_ALLOCATED';
  return 'PARTIALLY_ALLOCATED';
}

export function assertApprovedActiveOrg(state: PagirvuDemoState, orgId: string | null) {
  if (!orgId) throw new Error('Operation requires an organisation account.');
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org) throw new Error('Organisation record not found.');
  if (org.verificationStatus !== 'APPROVED' || org.organisationStatus !== 'ACTIVE') {
    throw new Error(
      `Only APPROVED and ACTIVE organisations can perform donation actions (Current: ${org.verificationStatus} / ${org.organisationStatus}).`,
    );
  }
  return org;
}

export const pagirvuMockService = {
  loginDemoUser(state: PagirvuDemoState, userId: string): ServiceResult {
    const user = state.users.find((u) => u.id === userId);
    if (!user) throw new Error('Demo user not found.');
    if (user.accountStatus === 'INACTIVE') {
      throw new Error('This account is INACTIVE and cannot log in.');
    }
    if (user.organisationId) {
      const org = state.organisations.find((o) => o.id === user.organisationId);
      if (org?.organisationStatus === 'INACTIVE') {
        throw new Error('This organisation is INACTIVE and login is blocked.');
      }
    }
    return {
      nextState: { ...state, currentUserId: user.id },
      message: `Signed in as ${user.fullName}`,
    };
  },

  loginByEmail(state: PagirvuDemoState, email: string): ServiceResult {
    const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      throw new Error('No demo account matched that email. Try a Demo Access preset below.');
    }
    return this.loginDemoUser(state, user.id);
  },

  logout(state: PagirvuDemoState): ServiceResult {
    return {
      nextState: { ...state, currentUserId: null },
      message: 'Signed out of demo session.',
    };
  },

  registerOrganisation(
    state: PagirvuDemoState,
    payload: {
      organisationType: OrganisationType;
      orgName: string;
      registrationNumber: string;
      address: string;
      city: string;
      contactEmail: string;
      contactPhone: string;
      fullName: string;
      loginEmail: string;
      userPhone: string;
      offersFood: boolean;
      offersGoods: boolean;
      providerClassification: ProviderClassification | null;
      initialDoc?: {
        documentType: DocumentType;
        customDocumentLabel?: string;
        fileName: string;
        contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
        fileSizeBytes: number;
        previewDataUrl?: string;
      };
      additionalDocs?: Array<{
        documentType: DocumentType;
        customDocumentLabel?: string;
        fileName: string;
        contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
        fileSizeBytes: number;
        previewDataUrl?: string;
      }>;
      isIndividualOrganizer?: boolean;
      eventName?: string;
      eventDate?: string;
      eventLocation?: string;
      identityDeclarationAccepted?: boolean;
      bankName?: string;
      branchName?: string;
      accountHolderName?: string;
      accountNumber?: string;
      ifscCode?: string;
      upiId?: string;
      upiQrCodeDataUrl?: string;
      upiQrCodeFileName?: string;
      officialDonationInstructions?: string;
      submitImmediately: boolean;
    },
  ): ServiceResult {
    if (state.users.some((u) => u.email.toLowerCase() === payload.loginEmail.trim().toLowerCase())) {
      throw new Error('A user with this login email already exists.');
    }
    if (payload.organisationType === 'PROVIDER' && !payload.offersFood && !payload.offersGoods) {
      throw new Error('Providers must enable at least Food or Goods donation capability.');
    }
    const isEventIndividual =
      payload.organisationType === 'PROVIDER' &&
      (payload.isIndividualOrganizer || payload.providerClassification === 'EVENT_BASED');

    if (isEventIndividual) {
      if (
        !payload.fullName?.trim() ||
        !payload.loginEmail?.trim() ||
        !payload.userPhone?.trim() ||
        !payload.eventName?.trim() ||
        !payload.eventDate?.trim() ||
        !payload.eventLocation?.trim() ||
        !payload.city?.trim()
      ) {
        throw new Error('Please complete all required Event Organiser Details.');
      }
      if (!payload.identityDeclarationAccepted) {
        throw new Error(
          'Please confirm the identity declaration stating the submitted details belong to you.',
        );
      }
      const submittedDocs = [
        ...(payload.initialDoc ? [payload.initialDoc] : []),
        ...(payload.additionalDocs ?? []),
      ];
      if (payload.submitImmediately) {
        const hasAadhaar = submittedDocs.some((d) => d.documentType === 'AADHAAR_CARD');
        const hasPhoto = submittedDocs.some((d) => d.documentType === 'PROFILE_PHOTO');
        if (!hasAadhaar || !hasPhoto) {
          throw new Error(
            'Aadhaar Card and a recent photograph/profile photo are required for Event-Based identity verification.',
          );
        }
      }
    }
    if (payload.organisationType === 'NGO') {
      if (
        !payload.bankName?.trim() ||
        !payload.branchName?.trim() ||
        !payload.accountHolderName?.trim() ||
        !payload.accountNumber?.trim() ||
        !payload.ifscCode?.trim() ||
        !payload.upiId?.trim() ||
        !payload.officialDonationInstructions?.trim()
      ) {
        throw new Error(
          'Trusts/NGOs must complete all required Donation & Payment Details fields.',
        );
      }
      if (!payload.upiId.includes('@')) {
        throw new Error('Please enter a valid UPI ID (e.g. trustname@bank).');
      }
    }
    if (payload.submitImmediately && !payload.initialDoc && !(payload.additionalDocs?.length)) {
      throw new Error('At least one supporting verification document is required before submitting for review.');
    }

    const ts = nowIso();
    const orgId = uid('org');
    const userId = uid('user');
    const submittedAt = payload.submitImmediately ? ts : null;

    const resolvedName = isEventIndividual
      ? payload.orgName.trim() || `${payload.fullName.trim()} — ${payload.eventName!.trim()}`
      : payload.orgName.trim();

    const newOrg = {
      id: orgId,
      name: resolvedName,
      organisationType: payload.organisationType,
      providerClassification:
        payload.organisationType === 'PROVIDER' ? payload.providerClassification : null,
      offersFood: payload.organisationType === 'PROVIDER' ? payload.offersFood : false,
      offersGoods: payload.organisationType === 'PROVIDER' ? payload.offersGoods : false,
      registrationNumber: isEventIndividual
        ? 'INDIVIDUAL-EVENT'
        : payload.registrationNumber.trim(),
      address: isEventIndividual ? payload.eventLocation!.trim() : payload.address.trim(),
      city: payload.city.trim(),
      contactEmail: isEventIndividual ? payload.loginEmail.trim() : payload.contactEmail.trim(),
      contactPhone: isEventIndividual ? payload.userPhone.trim() : payload.contactPhone.trim(),
      contactPerson: payload.fullName.trim(),
      isIndividualOrganizer: isEventIndividual || undefined,
      eventName: isEventIndividual ? payload.eventName?.trim() : undefined,
      eventDate: isEventIndividual ? payload.eventDate?.trim() : undefined,
      eventLocation: isEventIndividual ? payload.eventLocation?.trim() : undefined,
      identityDeclarationAccepted: isEventIndividual
        ? Boolean(payload.identityDeclarationAccepted)
        : undefined,
      bankName: payload.organisationType === 'NGO' ? payload.bankName?.trim() : undefined,
      branchName: payload.organisationType === 'NGO' ? payload.branchName?.trim() : undefined,
      accountHolderName:
        payload.organisationType === 'NGO' ? payload.accountHolderName?.trim() : undefined,
      accountNumber:
        payload.organisationType === 'NGO' ? payload.accountNumber?.trim() : undefined,
      ifscCode:
        payload.organisationType === 'NGO' ? payload.ifscCode?.trim().toUpperCase() : undefined,
      upiId: payload.organisationType === 'NGO' ? payload.upiId?.trim() : undefined,
      upiQrCodeDataUrl:
        payload.organisationType === 'NGO' && payload.upiQrCodeDataUrl
          ? payload.upiQrCodeDataUrl
          : undefined,
      upiQrCodeFileName:
        payload.organisationType === 'NGO' && payload.upiQrCodeDataUrl
          ? payload.upiQrCodeFileName?.trim()
          : undefined,
      officialDonationInstructions:
        payload.organisationType === 'NGO'
          ? payload.officialDonationInstructions?.trim() ?? ''
          : '',
      verificationStatus: 'PENDING' as const,
      organisationStatus: 'ACTIVE' as const,
      submittedForReviewAt: submittedAt,
      rejectionReason: null,
      statusNote: null,
      verifiedAt: null,
      createdAt: ts,
      updatedAt: ts,
    };

    const role: UserRole = payload.organisationType === 'PROVIDER' ? 'PROVIDER' : 'NGO';
    const newUser = {
      id: userId,
      organisationId: orgId,
      fullName: payload.fullName.trim(),
      email: payload.loginEmail.trim(),
      phone: payload.userPhone.trim(),
      role,
      accountStatus: 'ACTIVE' as const,
      mustChangePassword: false,
      demoPasswordHint: 'Demo@1234',
      createdAt: ts,
      updatedAt: ts,
    };

    const allIncomingDocs = [
      ...(payload.initialDoc ? [payload.initialDoc] : []),
      ...(payload.additionalDocs ?? []),
    ];
    const docs = [...state.verificationDocuments];
    for (const incomingDoc of [...allIncomingDocs].reverse()) {
      docs.unshift({
        id: uid('doc'),
        organisationId: orgId,
        documentType: incomingDoc.documentType,
        customDocumentLabel: incomingDoc.customDocumentLabel,
        originalFileName: incomingDoc.fileName,
        contentType: incomingDoc.contentType,
        fileSizeBytes: incomingDoc.fileSizeBytes,
        submittedAt: ts,
        reviewStatus: 'PENDING',
        reviewedBy: null,
        reviewNote: null,
        reviewedAt: null,
        previewDataUrl: incomingDoc.previewDataUrl,
        mockPreviewSummary: `Private Verification Document (${incomingDoc.fileName}) uploaded by ${newOrg.name} — Pending Admin review.`,
      });
    }

    let nextState: PagirvuDemoState = {
      ...state,
      currentUserId: userId,
      organisations: [newOrg, ...state.organisations],
      users: [newUser, ...state.users],
      verificationDocuments: docs,
    };
    nextState = {
      ...nextState,
      auditRecords: appendAudit(
        nextState,
        userId,
        payload.submitImmediately ? 'ORG_REGISTERED_AND_SUBMITTED' : 'ORG_REGISTERED',
        'Organisation',
        orgId,
        payload.submitImmediately
          ? `${newOrg.name} registered and submitted for Admin review.`
          : `${newOrg.name} registered in PENDING status (not yet submitted for review).`,
      ),
    };

    return {
      nextState,
      message: isEventIndividual
        ? 'Registration submitted successfully. Your identity documents are pending verification.'
        : payload.submitImmediately
          ? `${newOrg.name} registered and submitted for Admin verification.`
          : `${newOrg.name} registered in PENDING status. Upload a document and submit for review.`,
    };
  },

  updateOrganisationProfile(
    state: PagirvuDemoState,
    actorUserId: string,
    orgId: string,
    updates: {
      name: string;
      registrationNumber: string;
      address: string;
      city: string;
      offersFood: boolean;
      offersGoods: boolean;
      providerClassification: ProviderClassification | null;
      contactEmail: string;
      contactPhone: string;
      contactPerson: string;
      bankName?: string;
      branchName?: string;
      accountHolderName?: string;
      accountNumber?: string;
      ifscCode?: string;
      upiId?: string;
      upiQrCodeDataUrl?: string;
      upiQrCodeFileName?: string;
      officialDonationInstructions?: string;
    },
  ): ServiceResult {
    const org = state.organisations.find((o) => o.id === orgId);
    if (!org) throw new Error('Organisation not found.');
    if (org.organisationStatus === 'SUSPENDED' || org.organisationStatus === 'INACTIVE') {
      throw new Error('Suspended or inactive organisations cannot edit profile details.');
    }
    if (org.organisationType === 'NGO' && updates.upiId?.trim() && !updates.upiId.includes('@')) {
      throw new Error('Please enter a valid UPI ID (e.g. trustname@bank).');
    }

    const sensitiveChanged =
      org.name !== updates.name.trim() ||
      org.registrationNumber !== updates.registrationNumber.trim() ||
      org.address !== updates.address.trim() ||
      org.offersFood !== updates.offersFood ||
      org.offersGoods !== updates.offersGoods ||
      org.providerClassification !== updates.providerClassification;

    const ts = nowIso();
    const shouldReverify = org.verificationStatus === 'APPROVED' && sensitiveChanged;

    const nextQrDataUrl =
      org.organisationType === 'NGO'
        ? 'upiQrCodeDataUrl' in updates
          ? updates.upiQrCodeDataUrl || undefined
          : org.upiQrCodeDataUrl
        : org.upiQrCodeDataUrl;

    const nextQrFileName =
      org.organisationType === 'NGO'
        ? nextQrDataUrl
          ? 'upiQrCodeFileName' in updates
            ? updates.upiQrCodeFileName?.trim() || undefined
            : org.upiQrCodeFileName
          : undefined
        : org.upiQrCodeFileName;

    const updatedOrg = {
      ...org,
      name: updates.name.trim(),
      registrationNumber: updates.registrationNumber.trim(),
      address: updates.address.trim(),
      city: updates.city.trim(),
      offersFood: org.organisationType === 'PROVIDER' ? updates.offersFood : false,
      offersGoods: org.organisationType === 'PROVIDER' ? updates.offersGoods : false,
      providerClassification:
        org.organisationType === 'PROVIDER' ? updates.providerClassification : null,
      contactEmail: updates.contactEmail.trim(),
      contactPhone: updates.contactPhone.trim(),
      contactPerson: updates.contactPerson.trim(),
      bankName:
        org.organisationType === 'NGO'
          ? (updates.bankName ?? org.bankName ?? '').trim()
          : org.bankName,
      branchName:
        org.organisationType === 'NGO'
          ? (updates.branchName ?? org.branchName ?? '').trim()
          : org.branchName,
      accountHolderName:
        org.organisationType === 'NGO'
          ? (updates.accountHolderName ?? org.accountHolderName ?? '').trim()
          : org.accountHolderName,
      accountNumber:
        org.organisationType === 'NGO'
          ? (updates.accountNumber ?? org.accountNumber ?? '').trim()
          : org.accountNumber,
      ifscCode:
        org.organisationType === 'NGO'
          ? (updates.ifscCode ?? org.ifscCode ?? '').trim().toUpperCase()
          : org.ifscCode,
      upiId:
        org.organisationType === 'NGO'
          ? (updates.upiId ?? org.upiId ?? '').trim()
          : org.upiId,
      upiQrCodeDataUrl: nextQrDataUrl,
      upiQrCodeFileName: nextQrFileName,
      officialDonationInstructions:
        updates.officialDonationInstructions ?? org.officialDonationInstructions,
      verificationStatus: shouldReverify ? ('PENDING' as const) : org.verificationStatus,
      submittedForReviewAt: shouldReverify ? null : org.submittedForReviewAt,
      updatedAt: ts,
    };

    const nextState: PagirvuDemoState = {
      ...state,
      organisations: state.organisations.map((o) => (o.id === orgId ? updatedOrg : o)),
      auditRecords: appendAudit(
        state,
        actorUserId,
        shouldReverify ? 'ORG_SENSITIVE_UPDATE_REVERIFICATION' : 'ORG_CONTACT_UPDATED',
        'Organisation',
        orgId,
        shouldReverify
          ? `${updatedOrg.name} updated sensitive details; verification reset to PENDING for re-submission.`
          : `${updatedOrg.name} updated ordinary contact information while retaining ${updatedOrg.verificationStatus} status.`,
      ),
    };

    return {
      nextState,
      message: shouldReverify
        ? 'Sensitive profile fields changed. Verification reset to PENDING — please submit for Admin review.'
        : 'Organisation profile updated and recorded in audit log.',
    };
  },

  uploadVerificationDocument(
    state: PagirvuDemoState,
    actorUserId: string,
    orgId: string,
    docInput: {
      documentType: DocumentType;
      customDocumentLabel?: string;
      fileName: string;
      contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
      fileSizeBytes: number;
      replaceDocId?: string;
      previewDataUrl?: string;
    },
  ): ServiceResult {
    const org = state.organisations.find((o) => o.id === orgId);
    if (!org) throw new Error('Organisation not found.');
    if (org.organisationStatus !== 'ACTIVE') {
      throw new Error('Only active organisations can upload verification documents.');
    }
    if (docInput.fileSizeBytes > 2 * 1024 * 1024) {
      throw new Error('File exceeds the 2 MB upload limit.');
    }

    const ts = nowIso();
    const docs = state.verificationDocuments.map((d) =>
      docInput.replaceDocId && d.id === docInput.replaceDocId
        ? { ...d, reviewStatus: 'SUPERSEDED' as const }
        : d,
    );

    const newDoc = {
      id: uid('doc'),
      organisationId: orgId,
      documentType: docInput.documentType,
      customDocumentLabel: docInput.customDocumentLabel,
      originalFileName: docInput.fileName,
      contentType: docInput.contentType,
      fileSizeBytes: docInput.fileSizeBytes,
      submittedAt: ts,
      reviewStatus: 'PENDING' as const,
      reviewedBy: null,
      reviewNote: null,
      reviewedAt: null,
      previewDataUrl: docInput.previewDataUrl,
      mockPreviewSummary: `Private Document Preview: ${docInput.fileName} (${docInput.documentType}) uploaded for ${org.name}.`,
    };

    const wasApproved = org.verificationStatus === 'APPROVED';
    const nextOrgs = state.organisations.map((o) =>
      o.id === orgId
        ? {
            ...o,
            verificationStatus: wasApproved ? ('PENDING' as const) : o.verificationStatus,
            submittedForReviewAt: wasApproved ? null : o.submittedForReviewAt,
            updatedAt: ts,
          }
        : o,
    );

    const nextState: PagirvuDemoState = {
      ...state,
      organisations: nextOrgs,
      verificationDocuments: [newDoc, ...docs],
      auditRecords: appendAudit(
        state,
        actorUserId,
        docInput.replaceDocId ? 'DOC_REPLACED_SUPERSEDED' : 'DOC_UPLOADED',
        'VerificationDocument',
        newDoc.id,
        `${org.name} uploaded ${docInput.fileName} (${docInput.documentType})${
          docInput.replaceDocId ? ' replacing an earlier document (marked SUPERSEDED)' : ''
        }.`,
      ),
    };

    return {
      nextState,
      message: wasApproved
        ? 'Document uploaded. Verification reset to PENDING; submit for review when ready.'
        : 'Verification document uploaded. Submit for review when ready.',
    };
  },

  submitOrganisationForReview(
    state: PagirvuDemoState,
    actorUserId: string,
    orgId: string,
  ): ServiceResult {
    const org = state.organisations.find((o) => o.id === orgId);
    if (!org) throw new Error('Organisation not found.');
    const activeDocs = state.verificationDocuments.filter(
      (d) =>
        d.organisationId === orgId &&
        d.reviewStatus !== 'SUPERSEDED' &&
        d.reviewStatus !== 'REJECTED',
    );
    if (activeDocs.length === 0) {
      throw new Error(
        'Please upload at least one valid supporting verification document before submitting for Admin review.',
      );
    }

    const ts = nowIso();
    const nextState: PagirvuDemoState = {
      ...state,
      organisations: state.organisations.map((o) =>
        o.id === orgId
          ? {
              ...o,
              verificationStatus: 'PENDING',
              submittedForReviewAt: ts,
              rejectionReason: null,
              updatedAt: ts,
            }
          : o,
      ),
      auditRecords: appendAudit(
        state,
        actorUserId,
        'ORG_SUBMITTED_FOR_REVIEW',
        'Organisation',
        orgId,
        `${org.name} submitted application and ${activeDocs.length} supporting document(s) for Admin verification.`,
      ),
    };

    return {
      nextState,
      message: `${org.name} submitted to Admin verification queue.`,
    };
  },

  adminVerifyDecision(
    state: PagirvuDemoState,
    adminUserId: string,
    orgId: string,
    decision: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED',
    reason?: string,
  ): ServiceResult {
    const org = state.organisations.find((o) => o.id === orgId);
    if (!org) throw new Error('Organisation not found.');
    if (decision === 'REJECTED' && !reason?.trim()) {
      throw new Error('A rejection reason is mandatory.');
    }
    const ts = nowIso();
    const nextState: PagirvuDemoState = {
      ...state,
      organisations: state.organisations.map((o) =>
        o.id === orgId
          ? {
              ...o,
              verificationStatus: decision,
              submittedForReviewAt:
                decision === 'REJECTED' ? null : (o.submittedForReviewAt ?? ts),
              rejectionReason: decision === 'REJECTED' ? reason!.trim() : null,
              verifiedAt: decision === 'APPROVED' ? ts : o.verifiedAt,
              updatedAt: ts,
            }
          : o,
      ),
      verificationDocuments:
        decision === 'UNDER_REVIEW'
          ? state.verificationDocuments
          : state.verificationDocuments.map((d) =>
              d.organisationId === orgId && d.reviewStatus === 'PENDING'
                ? {
                    ...d,
                    reviewStatus: decision,
                    reviewedBy: adminUserId,
                    reviewNote:
                      decision === 'APPROVED'
                        ? 'Approved during Admin verification review.'
                        : reason!.trim(),
                    reviewedAt: ts,
                  }
                : d,
            ),
      auditRecords: appendAudit(
        state,
        adminUserId,
        decision === 'UNDER_REVIEW'
          ? 'ORG_MARKED_UNDER_REVIEW'
          : decision === 'APPROVED'
            ? 'ORG_APPROVED'
            : 'ORG_REJECTED',
        'Organisation',
        orgId,
        `${
          decision === 'UNDER_REVIEW'
            ? 'Marked Under Review:'
            : decision === 'APPROVED'
              ? org.isIndividualOrganizer
                ? 'Verified'
                : 'Approved'
              : 'Rejected'
        } ${org.name}${decision === 'REJECTED' ? ` — Reason: ${reason!.trim()}` : ''}.`,
      ),
    };

    return {
      nextState,
      message:
        decision === 'UNDER_REVIEW'
          ? `${org.name} status updated to Under Review.`
          : decision === 'APPROVED'
            ? `${org.name} ${org.isIndividualOrganizer ? 'verified' : 'approved'} successfully.`
            : `${org.name} rejected with recorded feedback.`,
    };
  },

  adminUpdateOrgStatus(
    state: PagirvuDemoState,
    adminUserId: string,
    orgId: string,
    organisationStatus: OrganisationStatus,
    note: string,
  ): ServiceResult {
    const org = state.organisations.find((o) => o.id === orgId);
    if (!org) throw new Error('Organisation not found.');
    const ts = nowIso();
    const nextState: PagirvuDemoState = {
      ...state,
      organisations: state.organisations.map((o) =>
        o.id === orgId
          ? {
              ...o,
              organisationStatus,
              statusNote: note.trim() || null,
              updatedAt: ts,
            }
          : o,
      ),
      auditRecords: appendAudit(
        state,
        adminUserId,
        `ORG_STATUS_${organisationStatus}`,
        'Organisation',
        orgId,
        `Set ${org.name} organisation_status to ${organisationStatus} (preserving verification_status: ${org.verificationStatus}). ${
          organisationStatus !== 'ACTIVE' ? 'Simulated active sessions invalidated.' : ''
        }`,
      ),
    };

    return {
      nextState,
      message: `${org.name} status updated to ${organisationStatus}.`,
    };
  },

  managerCreateAdmin(
    state: PagirvuDemoState,
    managerId: string,
    payload: { fullName: string; email: string; phone: string },
  ): ServiceResult {
    if (state.users.some((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const ts = nowIso();
    const adminId = uid('user-adm');
    const newAdmin = {
      id: adminId,
      organisationId: null,
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      role: 'ADMIN' as const,
      accountStatus: 'ACTIVE' as const,
      mustChangePassword: false,
      demoPasswordHint: 'Demo@1234',
      createdAt: ts,
      updatedAt: ts,
    };

    const nextState: PagirvuDemoState = {
      ...state,
      users: [newAdmin, ...state.users],
      auditRecords: appendAudit(
        state,
        managerId,
        'ADMIN_CREATED',
        'User',
        adminId,
        `Manager created Admin account for ${newAdmin.fullName} (${newAdmin.email}).`,
      ),
    };

    return {
      nextState,
      message: `Admin account created for ${newAdmin.fullName}.`,
    };
  },

  managerUpdateAdmin(
    state: PagirvuDemoState,
    managerId: string,
    adminId: string,
    payload: { fullName: string; phone: string },
  ): ServiceResult {
    const admin = state.users.find((u) => u.id === adminId && u.role === 'ADMIN');
    if (!admin) throw new Error('Admin user not found.');
    const ts = nowIso();
    const nextState: PagirvuDemoState = {
      ...state,
      users: state.users.map((u) =>
        u.id === adminId
          ? { ...u, fullName: payload.fullName.trim(), phone: payload.phone.trim(), updatedAt: ts }
          : u,
      ),
      auditRecords: appendAudit(
        state,
        managerId,
        'ADMIN_UPDATED',
        'User',
        adminId,
        `Manager updated Admin details for ${payload.fullName.trim()}.`,
      ),
    };
    return { nextState, message: 'Admin account details updated.' };
  },

  managerToggleAdminStatus(
    state: PagirvuDemoState,
    managerId: string,
    adminId: string,
    accountStatus: AccountStatus,
  ): ServiceResult {
    const admin = state.users.find((u) => u.id === adminId && u.role === 'ADMIN');
    if (!admin) throw new Error('Admin user not found.');
    const ts = nowIso();
    const nextState: PagirvuDemoState = {
      ...state,
      users: state.users.map((u) =>
        u.id === adminId ? { ...u, accountStatus, updatedAt: ts } : u,
      ),
      auditRecords: appendAudit(
        state,
        managerId,
        accountStatus === 'INACTIVE' ? 'ADMIN_DEACTIVATED' : 'ADMIN_ACTIVATED',
        'User',
        adminId,
        `Manager set Admin ${admin.fullName} account_status to ${accountStatus}${
          accountStatus === 'INACTIVE' ? ' (active sessions invalidated)' : ''
        }.`,
      ),
    };
    return {
      nextState,
      message: `Admin account ${accountStatus === 'INACTIVE' ? 'deactivated' : 'activated'}.`,
    };
  },

  createFoodOffer(
    state: PagirvuDemoState,
    actorUserId: string,
    orgId: string,
    payload: {
      foodName: string;
      description: string;
      servingArrangement: ServingArrangement;
      servingArrangementOther?: string;
      foodType: 'SURPLUS' | 'PLANNED';
      mealCategory: MealCategory;
      totalQuantity: number;
      quantityUnit?: FoodUnit;
      estimatedServings: number;
      preparationDatetime: string;
      lastConsumptionDatetime: string;
      availabilityDate: string;
      location: string;
      district?: string;
      deliveryTime: string;
      safetyDeclarationAccepted: boolean;
      imageUrl?: string;
    },
  ): ServiceResult {
    const org = assertApprovedActiveOrg(state, orgId);
    if (!org.offersFood) {
      throw new Error('This provider profile does not have Food donation capability enabled.');
    }
    if (!payload.servingArrangement) {
      throw new Error('Please specify how the food will be served to beneficiaries.');
    }
    if (
      payload.servingArrangement === 'OTHER' &&
      !payload.servingArrangementOther?.trim()
    ) {
      throw new Error('Please describe the serving arrangement when "Other" is selected.');
    }
    if (!payload.safetyDeclarationAccepted) {
      throw new Error('Food safety suitability declaration must be confirmed.');
    }
    if (payload.totalQuantity <= 0) {
      throw new Error('Quantity must be greater than zero.');
    }
    const prepDate = new Date(payload.preparationDatetime);
    const consumeDate = new Date(payload.lastConsumptionDatetime);
    if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
      throw new Error('Valid preparation and consume-by dates are required.');
    }
    if (consumeDate.getTime() <= prepDate.getTime()) {
      throw new Error('Last-consumption deadline must be after preparation date/time.');
    }
    if (consumeDate.getTime() <= Date.now()) {
      throw new Error('Last-consumption deadline must be in the future; expired food cannot be listed.');
    }

    const resolvedUnit: FoodUnit = payload.quantityUnit ?? 'SERVINGS';
    const ts = nowIso();
    const id = uid('food');
    const offer: FoodDonation = {
      id,
      providerOrganisationId: orgId,
      foodName: payload.foodName,
      description: payload.description,
      servingArrangement: payload.servingArrangement,
      servingArrangementOther:
        payload.servingArrangement === 'OTHER'
          ? payload.servingArrangementOther?.trim()
          : undefined,
      foodType: payload.foodType,
      mealCategory: payload.mealCategory,
      totalQuantity: payload.totalQuantity,
      quantityUnit: resolvedUnit,
      estimatedServings: payload.estimatedServings,
      preparationDatetime: payload.preparationDatetime.trim(),
      lastConsumptionDatetime: payload.lastConsumptionDatetime.trim(),
      availabilityDate: payload.availabilityDate.trim(),
      location: payload.location,
      district: payload.district?.trim() || org.city,
      deliveryTime: payload.deliveryTime.trim(),
      safetyDeclarationAccepted: payload.safetyDeclarationAccepted,
      imageUrl: payload.imageUrl,
      status: 'AVAILABLE',
      createdAt: ts,
    };
    const nextState: PagirvuDemoState = {
      ...state,
      foodDonations: [offer, ...state.foodDonations],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'FOOD_OFFER_CREATED',
        'FoodDonation',
        id,
        `${org.name} published ${payload.foodType} food offer: ${payload.foodName} (${payload.totalQuantity} ${resolvedUnit}).`,
      ),
    };
    return { nextState, message: 'Food donation listing published.' };
  },

  updateFoodOffer(
    state: PagirvuDemoState,
    actorUserId: string,
    offerId: string,
    updates: Partial<FoodDonation>,
  ): ServiceResult {
    const existing = state.foodDonations.find((f) => f.id === offerId);
    if (!existing) throw new Error('Food offer not found.');
    const updated: FoodDonation = { ...existing, ...updates };
    if (updates.status !== 'CLOSED') {
      if (existing.status === 'CLOSED') {
        throw new Error('Closed food listings cannot be edited.');
      }
      if (isFoodExpired(existing)) {
        throw new Error('Expired food listings cannot be edited.');
      }
      if (updated.servingArrangement === 'OTHER' && !updated.servingArrangementOther?.trim()) {
        throw new Error('Please describe the serving arrangement when "Other" is selected.');
      }
      if (updated.servingArrangement !== 'OTHER') {
        updated.servingArrangementOther = undefined;
      } else if (updated.servingArrangementOther) {
        updated.servingArrangementOther = updated.servingArrangementOther.trim();
      }
      const allocated = getFoodAllocatedQuantity(offerId, state.foodDonationRequests);
      if (updated.totalQuantity < allocated) {
        throw new Error(
          `Total quantity cannot be reduced below already allocated quantity (${allocated} ${existing.quantityUnit}).`,
        );
      }
      const prepDate = new Date(updated.preparationDatetime);
      const consumeDate = new Date(updated.lastConsumptionDatetime);
      if (Number.isNaN(prepDate.getTime()) || Number.isNaN(consumeDate.getTime())) {
        throw new Error('Valid preparation and consume-by dates are required.');
      }
      if (consumeDate.getTime() <= prepDate.getTime()) {
        throw new Error('Last-consumption deadline must be after preparation date/time.');
      }
      if (consumeDate.getTime() <= Date.now()) {
        throw new Error('Last-consumption deadline must be in the future.');
      }
      updated.status = recomputeFoodOfferStatus(updated, state.foodDonationRequests);
    }
    const nextState: PagirvuDemoState = {
      ...state,
      foodDonations: state.foodDonations.map((f) => (f.id === offerId ? updated : f)),
      auditRecords: appendAudit(
        state,
        actorUserId,
        'FOOD_OFFER_UPDATED',
        'FoodDonation',
        offerId,
        `Updated food listing ${updated.foodName} (status: ${updated.status}).`,
      ),
    };
    return { nextState, message: 'Food donation listing updated.' };
  },

  createFoodRequirement(
    state: PagirvuDemoState,
    actorUserId: string,
    ngoOrgId: string,
    payload: {
      title: string;
      mealCategory: MealCategory;
      requiredDate: string;
      requiredQuantity: number;
      quantityUnit: FoodUnit;
      estimatedPeople: number;
      location: string;
      notes: string;
    },
  ): ServiceResult {
    const org = assertApprovedActiveOrg(state, ngoOrgId);
    const id = uid('freq-req');
    const req = {
      id,
      ngoOrganisationId: ngoOrgId,
      ...payload,
      status: 'OPEN' as const,
      createdAt: nowIso(),
    };
    const nextState: PagirvuDemoState = {
      ...state,
      foodRequirements: [req, ...state.foodRequirements],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'FOOD_REQUIREMENT_CREATED',
        'FoodRequirement',
        id,
        `${org.name} published food requirement: ${payload.title} (${payload.requiredQuantity} ${payload.quantityUnit}).`,
      ),
    };
    return { nextState, message: 'Food requirement published.' };
  },

  updateFoodRequirementStatus(
    state: PagirvuDemoState,
    actorUserId: string,
    reqId: string,
    status: PagirvuDemoState['foodRequirements'][number]['status'],
  ): ServiceResult {
    const req = state.foodRequirements.find((r) => r.id === reqId);
    if (!req) throw new Error('Food requirement not found.');
    const nextState: PagirvuDemoState = {
      ...state,
      foodRequirements: state.foodRequirements.map((r) =>
        r.id === reqId ? { ...r, status } : r,
      ),
      auditRecords: appendAudit(
        state,
        actorUserId,
        'FOOD_REQUIREMENT_STATUS_UPDATED',
        'FoodRequirement',
        reqId,
        `Updated food requirement "${req.title}" status to ${status}.`,
      ),
    };
    return { nextState, message: `Requirement marked ${status}.` };
  },

  createFoodRequestOrResponse(
    state: PagirvuDemoState,
    actorUserId: string,
    payload: {
      foodDonationId: string;
      ngoOrganisationId: string;
      foodRequirementId: string | null;
      initiatedBy: 'PROVIDER' | 'NGO';
      proposedQuantity: number;
      note?: string;
    },
  ): ServiceResult {
    const offer = state.foodDonations.find((f) => f.id === payload.foodDonationId);
    if (!offer) throw new Error('Selected food listing not found.');
    if (offer.status === 'CLOSED' || isFoodExpired(offer)) {
      throw new Error('Cannot create request for a closed or expired food listing.');
    }
    assertApprovedActiveOrg(state, offer.providerOrganisationId);
    assertApprovedActiveOrg(state, payload.ngoOrganisationId);

    if (payload.initiatedBy === 'PROVIDER' && !payload.foodRequirementId) {
      throw new Error('Provider responses must link to the NGO food requirement.');
    }
    if (payload.foodRequirementId) {
      const req = state.foodRequirements.find((r) => r.id === payload.foodRequirementId);
      if (!req) throw new Error('Linked food requirement not found.');
      if (req.ngoOrganisationId !== payload.ngoOrganisationId) {
        throw new Error('Food requirement must belong to the receiving NGO.');
      }
      if (!areUnitsCompatible(offer.quantityUnit, req.quantityUnit)) {
        throw new Error(
          `Incompatible quantity units: Offer uses ${offer.quantityUnit}, while Requirement uses ${req.quantityUnit}.`,
        );
      }
    }

    const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
    if (payload.proposedQuantity <= 0 || payload.proposedQuantity > remaining) {
      throw new Error(`Proposed quantity must be between 1 and ${remaining} ${offer.quantityUnit}.`);
    }

    const id = uid('freq');
    const newReq = {
      id,
      foodDonationId: payload.foodDonationId,
      ngoOrganisationId: payload.ngoOrganisationId,
      foodRequirementId: payload.foodRequirementId,
      initiatedBy: payload.initiatedBy,
      proposedQuantity: payload.proposedQuantity,
      revisedQuantity: null,
      agreedQuantity: null,
      decisionNote: payload.note?.trim() || null,
      status: 'PENDING' as const,
      createdAt: nowIso(),
      respondedAt: null,
    };

    const nextState: PagirvuDemoState = {
      ...state,
      foodDonationRequests: [newReq, ...state.foodDonationRequests],
      auditRecords: appendAudit(
        state,
        actorUserId,
        payload.initiatedBy === 'PROVIDER' ? 'FOOD_RESPONSE_SENT' : 'FOOD_REQUEST_SENT',
        'FoodDonationRequest',
        id,
        `${payload.initiatedBy} submitted request/response for ${payload.proposedQuantity} ${offer.quantityUnit} of ${offer.foodName}.`,
      ),
    };
    return {
      nextState,
      message:
        payload.initiatedBy === 'PROVIDER'
          ? 'Offer response sent to NGO for acceptance.'
          : 'Food request sent to Provider for approval.',
    };
  },

  decideFoodRequest(
    state: PagirvuDemoState,
    actorUserId: string,
    requestId: string,
    action: 'ACCEPT' | 'REJECT' | 'PROPOSE_REVISION' | 'ACCEPT_REVISION' | 'REJECT_REVISION',
    revisedQty?: number,
    note?: string,
  ): ServiceResult {
    const req = state.foodDonationRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Food request not found.');
    const offer = state.foodDonations.find((f) => f.id === req.foodDonationId);
    if (!offer) throw new Error('Food listing not found.');
    if (
      (action === 'ACCEPT' || action === 'PROPOSE_REVISION' || action === 'ACCEPT_REVISION') &&
      (offer.status === 'CLOSED' || isFoodExpired(offer))
    ) {
      throw new Error('Cannot accept, revise, or allocate an expired or closed food listing.');
    }
    const remaining = getFoodRemainingQuantity(offer, state.foodDonationRequests);
    const ts = nowIso();

    let updatedReq = { ...req, respondedAt: ts, decisionNote: note?.trim() || req.decisionNote };

    if (action === 'ACCEPT') {
      if (req.proposedQuantity > remaining) {
        throw new Error(`Cannot accept ${req.proposedQuantity}: only ${remaining} ${offer.quantityUnit} remaining.`);
      }
      updatedReq = { ...updatedReq, status: 'ACCEPTED', agreedQuantity: req.proposedQuantity };
    } else if (action === 'PROPOSE_REVISION') {
      if (!revisedQty || revisedQty <= 0 || revisedQty > remaining) {
        throw new Error(`Revised quantity must be between 1 and ${remaining} ${offer.quantityUnit}.`);
      }
      updatedReq = { ...updatedReq, status: 'REVISION_PROPOSED', revisedQuantity: revisedQty };
    } else if (action === 'ACCEPT_REVISION') {
      const agreed = req.revisedQuantity ?? req.proposedQuantity;
      if (agreed > remaining) {
        throw new Error(`Cannot accept ${agreed}: only ${remaining} ${offer.quantityUnit} remaining.`);
      }
      updatedReq = { ...updatedReq, status: 'ACCEPTED', agreedQuantity: agreed };
    } else {
      updatedReq = { ...updatedReq, status: 'REJECTED' };
    }

    const nextRequests = state.foodDonationRequests.map((r) =>
      r.id === requestId ? updatedReq : r,
    );
    const nextOffers = state.foodDonations.map((f) =>
      f.id === offer.id ? { ...f, status: recomputeFoodOfferStatus(f, nextRequests) } : f,
    );
    const nextReqs = state.foodRequirements.map((nr) => {
      if (nr.id !== req.foodRequirementId) return nr;
      const fulfilledTotal = nextRequests
        .filter((r) => r.foodRequirementId === nr.id && r.status === 'ACCEPTED')
        .reduce((sum, r) => sum + (r.agreedQuantity ?? 0), 0);
      if (fulfilledTotal <= 0) return nr;
      return {
        ...nr,
        status:
          fulfilledTotal >= nr.requiredQuantity
            ? ('FULFILLED' as const)
            : ('PARTIALLY_FULFILLED' as const),
      };
    });

    const nextState: PagirvuDemoState = {
      ...state,
      foodDonationRequests: nextRequests,
      foodDonations: nextOffers,
      foodRequirements: nextReqs,
      auditRecords: appendAudit(
        state,
        actorUserId,
        `FOOD_REQUEST_${updatedReq.status}`,
        'FoodDonationRequest',
        requestId,
        `Food request ${requestId} updated to ${updatedReq.status}${
          updatedReq.agreedQuantity ? ` (${updatedReq.agreedQuantity} ${offer.quantityUnit} allocated)` : ''
        }.`,
      ),
    };

    return {
      nextState,
      message:
        action === 'PROPOSE_REVISION'
          ? `Revised quantity (${revisedQty} ${offer.quantityUnit}) proposed. Awaiting NGO acceptance.`
          : `Request ${updatedReq.status.toLowerCase().replace('_', ' ')}.`,
    };
  },

  createAndMarkFoodHandover(
    state: PagirvuDemoState,
    actorUserId: string,
    requestId: string,
    batchLabel: string,
    quantitySent: number,
  ): ServiceResult {
    const req = state.foodDonationRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'ACCEPTED' || !req.agreedQuantity) {
      throw new Error('Handover batches can only be created for ACCEPTED requests.');
    }
    const offer = state.foodDonations.find((f) => f.id === req.foodDonationId);
    if (!offer || offer.status === 'CLOSED' || isFoodExpired(offer)) {
      throw new Error('Cannot mark handover for an expired or closed food listing.');
    }
    const alreadySent = getFoodSentForRequest(requestId, state.foodHandovers);
    const maxAllowed = req.agreedQuantity - alreadySent;
    if (quantitySent <= 0 || quantitySent > maxAllowed) {
      throw new Error(
        `Quantity sent must be between 1 and ${maxAllowed} (remaining of ${req.agreedQuantity} agreed).`,
      );
    }

    const ts = nowIso();
    const id = uid('fho');
    const handover = {
      id,
      foodDonationRequestId: requestId,
      batchLabel: batchLabel.trim() || `Batch #${state.foodHandovers.filter((h) => h.foodDonationRequestId === requestId).length + 1}`,
      providerMarkedAt: ts,
      ngoConfirmedAt: null,
      quantitySent,
      quantityReceived: null,
      conditionNote: null,
      discrepancyFlagged: false,
      discrepancyResolutionNote: null,
      confirmationStatus: 'HANDED_OVER' as const,
      createdAt: ts,
    };

    const nextState: PagirvuDemoState = {
      ...state,
      foodHandovers: [handover, ...state.foodHandovers],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'FOOD_HANDOVER_DISPATCHED',
        'FoodHandoverConfirmation',
        id,
        `Provider created & marked ${handover.batchLabel} handed over (${quantitySent}).`,
      ),
    };
    return { nextState, message: `${handover.batchLabel} marked as handed over.` };
  },

  confirmFoodReceipt(
    state: PagirvuDemoState,
    actorUserId: string,
    handoverId: string,
    quantityReceived: number,
    conditionNote: string,
    discrepancyResolutionNote?: string,
  ): ServiceResult {
    const ho = state.foodHandovers.find((h) => h.id === handoverId);
    if (!ho) throw new Error('Handover batch not found.');
    if (quantityReceived < 0 || quantityReceived > ho.quantitySent) {
      throw new Error(`Received quantity must not exceed quantity sent (${ho.quantitySent}).`);
    }
    const isPartial = quantityReceived < ho.quantitySent;
    if (isPartial && !conditionNote.trim()) {
      throw new Error('Please explain the partial receipt / discrepancy in the condition note.');
    }
    const ts = nowIso();
    const updated = {
      ...ho,
      ngoConfirmedAt: ts,
      quantityReceived,
      conditionNote: conditionNote.trim(),
      discrepancyFlagged: isPartial,
      discrepancyResolutionNote: discrepancyResolutionNote?.trim() || null,
      confirmationStatus: isPartial
        ? ('PARTIALLY_RECEIVED' as const)
        : ('RECEIVED' as const),
    };

    const nextState: PagirvuDemoState = {
      ...state,
      foodHandovers: state.foodHandovers.map((h) => (h.id === handoverId ? updated : h)),
      auditRecords: appendAudit(
        state,
        actorUserId,
        isPartial ? 'FOOD_PARTIAL_RECEIPT_CONFIRMED' : 'FOOD_RECEIPT_CONFIRMED',
        'FoodHandoverConfirmation',
        handoverId,
        `NGO confirmed receipt of ${quantityReceived}/${ho.quantitySent} on ${ho.batchLabel}.`,
      ),
    };
    return {
      nextState,
      message: isPartial
        ? `Partial receipt (${quantityReceived}/${ho.quantitySent}) confirmed and flagged.`
        : `Full receipt (${quantityReceived}) confirmed.`,
    };
  },

  recordFoodDistribution(
    state: PagirvuDemoState,
    actorUserId: string,
    handoverId: string,
    payload: {
      distributedQuantity: number;
      distributionDate: string;
      beneficiarySummary: string;
      notes: string;
    },
  ): ServiceResult {
    const ho = state.foodHandovers.find((h) => h.id === handoverId);
    if (!ho || ho.quantityReceived === null) {
      throw new Error('Distribution can only be recorded against a confirmed handover receipt.');
    }
    const alreadyDist = state.foodDistributions
      .filter((d) => d.foodHandoverConfirmationId === handoverId)
      .reduce((sum, d) => sum + d.distributedQuantity, 0);
    const remaining = ho.quantityReceived - alreadyDist;
    if (payload.distributedQuantity <= 0 || payload.distributedQuantity > remaining) {
      throw new Error(
        `Distributed quantity cannot exceed remaining received quantity (${remaining}).`,
      );
    }
    const id = uid('fdist');
    const dist = {
      id,
      foodHandoverConfirmationId: handoverId,
      ...payload,
      createdAt: nowIso(),
    };
    const nextState: PagirvuDemoState = {
      ...state,
      foodDistributions: [dist, ...state.foodDistributions],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'FOOD_DISTRIBUTION_RECORDED',
        'FoodDistributionRecord',
        id,
        `Recorded distribution of ${payload.distributedQuantity} units to "${payload.beneficiarySummary}".`,
      ),
    };
    return { nextState, message: 'Food distribution record saved.' };
  },

  createGoodsOffer(
    state: PagirvuDemoState,
    actorUserId: string,
    orgId: string,
    payload: {
      itemName: string;
      category: GoodsCategory;
      description: string;
      condition: GoodsCondition;
      totalQuantity: number;
      quantityUnit: GoodsUnit;
      availabilityDate: string;
      location: string;
      imageUrl?: string;
    },
  ): ServiceResult {
    const org = assertApprovedActiveOrg(state, orgId);
    if (!org.offersGoods) {
      throw new Error('This provider profile does not have Goods donation capability enabled.');
    }
    if (payload.totalQuantity <= 0) {
      throw new Error('Quantity must be greater than zero.');
    }
    const id = uid('goods');
    const offer = {
      id,
      providerOrganisationId: orgId,
      ...payload,
      status: 'AVAILABLE' as const,
      createdAt: nowIso(),
    };
    const nextState: PagirvuDemoState = {
      ...state,
      goodsDonations: [offer, ...state.goodsDonations],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'GOODS_OFFER_CREATED',
        'GoodsDonation',
        id,
        `${org.name} published goods offer: ${payload.itemName} (${payload.totalQuantity} ${payload.quantityUnit}).`,
      ),
    };
    return { nextState, message: 'Goods donation listing published.' };
  },

  updateGoodsOffer(
    state: PagirvuDemoState,
    actorUserId: string,
    offerId: string,
    updates: Partial<PagirvuDemoState['goodsDonations'][number]>,
  ): ServiceResult {
    const existing = state.goodsDonations.find((g) => g.id === offerId);
    if (!existing) throw new Error('Goods offer not found.');
    const updated = { ...existing, ...updates };
    const nextState: PagirvuDemoState = {
      ...state,
      goodsDonations: state.goodsDonations.map((g) => (g.id === offerId ? updated : g)),
      auditRecords: appendAudit(
        state,
        actorUserId,
        'GOODS_OFFER_UPDATED',
        'GoodsDonation',
        offerId,
        `Updated goods listing ${updated.itemName} (status: ${updated.status}).`,
      ),
    };
    return { nextState, message: 'Goods donation listing updated.' };
  },

  createGoodsRequirement(
    state: PagirvuDemoState,
    actorUserId: string,
    ngoOrgId: string,
    payload: {
      itemName: string;
      category: GoodsCategory;
      description: string;
      requiredQuantity: number;
      quantityUnit: GoodsUnit;
      requiredByDate: string;
      location: string;
    },
  ): ServiceResult {
    const org = assertApprovedActiveOrg(state, ngoOrgId);
    const id = uid('greq-req');
    const req = {
      id,
      ngoOrganisationId: ngoOrgId,
      ...payload,
      status: 'OPEN' as const,
      createdAt: nowIso(),
    };
    const nextState: PagirvuDemoState = {
      ...state,
      goodsRequirements: [req, ...state.goodsRequirements],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'GOODS_REQUIREMENT_CREATED',
        'GoodsRequirement',
        id,
        `${org.name} published goods requirement: ${payload.itemName} (${payload.requiredQuantity} ${payload.quantityUnit}).`,
      ),
    };
    return { nextState, message: 'Goods requirement published.' };
  },

  updateGoodsRequirementStatus(
    state: PagirvuDemoState,
    actorUserId: string,
    reqId: string,
    status: PagirvuDemoState['goodsRequirements'][number]['status'],
  ): ServiceResult {
    const req = state.goodsRequirements.find((r) => r.id === reqId);
    if (!req) throw new Error('Goods requirement not found.');
    const nextState: PagirvuDemoState = {
      ...state,
      goodsRequirements: state.goodsRequirements.map((r) =>
        r.id === reqId ? { ...r, status } : r,
      ),
      auditRecords: appendAudit(
        state,
        actorUserId,
        'GOODS_REQUIREMENT_STATUS_UPDATED',
        'GoodsRequirement',
        reqId,
        `Updated goods requirement "${req.itemName}" status to ${status}.`,
      ),
    };
    return { nextState, message: `Goods requirement marked ${status}.` };
  },

  createGoodsRequestOrResponse(
    state: PagirvuDemoState,
    actorUserId: string,
    payload: {
      goodsDonationId: string;
      ngoOrganisationId: string;
      goodsRequirementId: string | null;
      initiatedBy: 'PROVIDER' | 'NGO';
      proposedQuantity: number;
      note?: string;
    },
  ): ServiceResult {
    const offer = state.goodsDonations.find((g) => g.id === payload.goodsDonationId);
    if (!offer) throw new Error('Selected goods listing not found.');
    if (offer.status === 'CLOSED' || offer.status === 'EXPIRED') {
      throw new Error('Cannot request a closed or expired goods listing.');
    }
    assertApprovedActiveOrg(state, offer.providerOrganisationId);
    assertApprovedActiveOrg(state, payload.ngoOrganisationId);

    if (payload.initiatedBy === 'PROVIDER' && !payload.goodsRequirementId) {
      throw new Error('Provider responses must link to the NGO goods requirement.');
    }
    if (payload.goodsRequirementId) {
      const req = state.goodsRequirements.find((r) => r.id === payload.goodsRequirementId);
      if (!req) throw new Error('Linked goods requirement not found.');
      if (req.ngoOrganisationId !== payload.ngoOrganisationId) {
        throw new Error('Goods requirement must belong to the receiving NGO.');
      }
      if (!areUnitsCompatible(offer.quantityUnit, req.quantityUnit)) {
        throw new Error(
          `Incompatible quantity units: Offer uses ${offer.quantityUnit}, while Requirement uses ${req.quantityUnit}.`,
        );
      }
    }

    const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
    if (payload.proposedQuantity <= 0 || payload.proposedQuantity > remaining) {
      throw new Error(`Proposed quantity must be between 1 and ${remaining} ${offer.quantityUnit}.`);
    }

    const id = uid('greq');
    const newReq = {
      id,
      goodsDonationId: payload.goodsDonationId,
      ngoOrganisationId: payload.ngoOrganisationId,
      goodsRequirementId: payload.goodsRequirementId,
      initiatedBy: payload.initiatedBy,
      proposedQuantity: payload.proposedQuantity,
      revisedQuantity: null,
      agreedQuantity: null,
      decisionNote: payload.note?.trim() || null,
      status: 'PENDING' as const,
      createdAt: nowIso(),
      respondedAt: null,
    };

    const nextState: PagirvuDemoState = {
      ...state,
      goodsDonationRequests: [newReq, ...state.goodsDonationRequests],
      auditRecords: appendAudit(
        state,
        actorUserId,
        payload.initiatedBy === 'PROVIDER' ? 'GOODS_RESPONSE_SENT' : 'GOODS_REQUEST_SENT',
        'GoodsDonationRequest',
        id,
        `${payload.initiatedBy} submitted goods request/response for ${payload.proposedQuantity} ${offer.quantityUnit} of ${offer.itemName}.`,
      ),
    };
    return {
      nextState,
      message:
        payload.initiatedBy === 'PROVIDER'
          ? 'Goods offer response sent to NGO.'
          : 'Goods request sent to Provider.',
    };
  },

  decideGoodsRequest(
    state: PagirvuDemoState,
    actorUserId: string,
    requestId: string,
    action: 'ACCEPT' | 'REJECT' | 'PROPOSE_REVISION' | 'ACCEPT_REVISION' | 'REJECT_REVISION',
    revisedQty?: number,
    note?: string,
  ): ServiceResult {
    const req = state.goodsDonationRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Goods request not found.');
    const offer = state.goodsDonations.find((g) => g.id === req.goodsDonationId);
    if (!offer) throw new Error('Goods listing not found.');
    const remaining = getGoodsRemainingQuantity(offer, state.goodsDonationRequests);
    const ts = nowIso();

    let updatedReq = { ...req, respondedAt: ts, decisionNote: note?.trim() || req.decisionNote };
    if (action === 'ACCEPT') {
      if (req.proposedQuantity > remaining) {
        throw new Error(`Only ${remaining} ${offer.quantityUnit} remaining.`);
      }
      updatedReq = { ...updatedReq, status: 'ACCEPTED', agreedQuantity: req.proposedQuantity };
    } else if (action === 'PROPOSE_REVISION') {
      if (!revisedQty || revisedQty <= 0 || revisedQty > remaining) {
        throw new Error(`Revised quantity must be between 1 and ${remaining} ${offer.quantityUnit}.`);
      }
      updatedReq = { ...updatedReq, status: 'REVISION_PROPOSED', revisedQuantity: revisedQty };
    } else if (action === 'ACCEPT_REVISION') {
      const agreed = req.revisedQuantity ?? req.proposedQuantity;
      if (agreed > remaining) {
        throw new Error(`Only ${remaining} ${offer.quantityUnit} remaining.`);
      }
      updatedReq = { ...updatedReq, status: 'ACCEPTED', agreedQuantity: agreed };
    } else {
      updatedReq = { ...updatedReq, status: 'REJECTED' };
    }

    const nextRequests = state.goodsDonationRequests.map((r) =>
      r.id === requestId ? updatedReq : r,
    );
    const nextOffers = state.goodsDonations.map((g) =>
      g.id === offer.id ? { ...g, status: recomputeGoodsOfferStatus(g, nextRequests) } : g,
    );
    const nextReqs = state.goodsRequirements.map((nr) => {
      if (nr.id !== req.goodsRequirementId) return nr;
      const fulfilledTotal = nextRequests
        .filter((r) => r.goodsRequirementId === nr.id && r.status === 'ACCEPTED')
        .reduce((sum, r) => sum + (r.agreedQuantity ?? 0), 0);
      if (fulfilledTotal <= 0) return nr;
      return {
        ...nr,
        status:
          fulfilledTotal >= nr.requiredQuantity
            ? ('FULFILLED' as const)
            : ('PARTIALLY_FULFILLED' as const),
      };
    });

    const nextState: PagirvuDemoState = {
      ...state,
      goodsDonationRequests: nextRequests,
      goodsDonations: nextOffers,
      goodsRequirements: nextReqs,
      auditRecords: appendAudit(
        state,
        actorUserId,
        `GOODS_REQUEST_${updatedReq.status}`,
        'GoodsDonationRequest',
        requestId,
        `Goods request ${requestId} updated to ${updatedReq.status}.`,
      ),
    };

    return {
      nextState,
      message:
        action === 'PROPOSE_REVISION'
          ? `Revised quantity (${revisedQty} ${offer.quantityUnit}) proposed.`
          : `Goods request ${updatedReq.status.toLowerCase().replace('_', ' ')}.`,
    };
  },

  createAndMarkGoodsHandover(
    state: PagirvuDemoState,
    actorUserId: string,
    requestId: string,
    batchLabel: string,
    quantitySent: number,
  ): ServiceResult {
    const req = state.goodsDonationRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'ACCEPTED' || !req.agreedQuantity) {
      throw new Error('Handover batches require an ACCEPTED request.');
    }
    const alreadySent = getGoodsSentForRequest(requestId, state.goodsHandovers);
    const maxAllowed = req.agreedQuantity - alreadySent;
    if (quantitySent <= 0 || quantitySent > maxAllowed) {
      throw new Error(`Quantity sent must be between 1 and ${maxAllowed}.`);
    }

    const ts = nowIso();
    const id = uid('gho');
    const handover = {
      id,
      goodsDonationRequestId: requestId,
      batchLabel: batchLabel.trim() || `Batch #${state.goodsHandovers.filter((h) => h.goodsDonationRequestId === requestId).length + 1}`,
      providerMarkedAt: ts,
      ngoConfirmedAt: null,
      quantitySent,
      quantityReceived: null,
      conditionNote: null,
      discrepancyFlagged: false,
      discrepancyResolutionNote: null,
      confirmationStatus: 'HANDED_OVER' as const,
      createdAt: ts,
    };

    const nextState: PagirvuDemoState = {
      ...state,
      goodsHandovers: [handover, ...state.goodsHandovers],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'GOODS_HANDOVER_DISPATCHED',
        'GoodsHandoverConfirmation',
        id,
        `Provider dispatched ${handover.batchLabel} (${quantitySent}).`,
      ),
    };
    return { nextState, message: `${handover.batchLabel} marked as handed over.` };
  },

  confirmGoodsReceipt(
    state: PagirvuDemoState,
    actorUserId: string,
    handoverId: string,
    quantityReceived: number,
    conditionNote: string,
    discrepancyResolutionNote?: string,
  ): ServiceResult {
    const ho = state.goodsHandovers.find((h) => h.id === handoverId);
    if (!ho) throw new Error('Goods handover batch not found.');
    if (quantityReceived < 0 || quantityReceived > ho.quantitySent) {
      throw new Error(`Received quantity must not exceed quantity sent (${ho.quantitySent}).`);
    }
    const isPartial = quantityReceived < ho.quantitySent;
    if (!conditionNote.trim()) {
      throw new Error('Condition confirmation note is required.');
    }

    const ts = nowIso();
    const updated = {
      ...ho,
      ngoConfirmedAt: ts,
      quantityReceived,
      conditionNote: conditionNote.trim(),
      discrepancyFlagged: isPartial,
      discrepancyResolutionNote: discrepancyResolutionNote?.trim() || null,
      confirmationStatus: isPartial
        ? ('PARTIALLY_RECEIVED' as const)
        : ('RECEIVED' as const),
    };

    const nextState: PagirvuDemoState = {
      ...state,
      goodsHandovers: state.goodsHandovers.map((h) => (h.id === handoverId ? updated : h)),
      auditRecords: appendAudit(
        state,
        actorUserId,
        isPartial ? 'GOODS_PARTIAL_RECEIPT_CONFIRMED' : 'GOODS_RECEIPT_CONFIRMED',
        'GoodsHandoverConfirmation',
        handoverId,
        `NGO confirmed goods receipt (${quantityReceived}/${ho.quantitySent}) on ${ho.batchLabel}.`,
      ),
    };

    return {
      nextState,
      message: isPartial
        ? `Partial goods receipt (${quantityReceived}/${ho.quantitySent}) confirmed & flagged.`
        : `Goods receipt (${quantityReceived}) and condition confirmed.`,
    };
  },

  recordGoodsDistribution(
    state: PagirvuDemoState,
    actorUserId: string,
    handoverId: string,
    payload: {
      distributedQuantity: number;
      distributionDate: string;
      beneficiarySummary: string;
      notes: string;
    },
  ): ServiceResult {
    const ho = state.goodsHandovers.find((h) => h.id === handoverId);
    if (!ho || ho.quantityReceived === null) {
      throw new Error('Distribution requires a confirmed goods handover receipt.');
    }
    const alreadyDist = state.goodsDistributions
      .filter((d) => d.goodsHandoverConfirmationId === handoverId)
      .reduce((sum, d) => sum + d.distributedQuantity, 0);
    const remaining = ho.quantityReceived - alreadyDist;
    if (payload.distributedQuantity <= 0 || payload.distributedQuantity > remaining) {
      throw new Error(
        `Distributed quantity cannot exceed remaining received quantity (${remaining}).`,
      );
    }

    const id = uid('gdist');
    const dist = {
      id,
      goodsHandoverConfirmationId: handoverId,
      ...payload,
      createdAt: nowIso(),
    };
    const nextState: PagirvuDemoState = {
      ...state,
      goodsDistributions: [dist, ...state.goodsDistributions],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'GOODS_DISTRIBUTION_RECORDED',
        'GoodsDistributionRecord',
        id,
        `Recorded goods distribution of ${payload.distributedQuantity} units to "${payload.beneficiarySummary}".`,
      ),
    };
    return { nextState, message: 'Goods distribution record saved.' };
  },

  recordMoneyContribution(
    state: PagirvuDemoState,
    actorUserId: string,
    donorOrgId: string,
    payload: {
      ngoOrganisationId: string;
      reportedAmount: number;
      currency: string;
      contributionDate: string;
      referenceNote: string;
      donorNote: string;
    },
  ): ServiceResult {
    const donorOrg = assertApprovedActiveOrg(state, donorOrgId);
    const ngoOrg = assertApprovedActiveOrg(state, payload.ngoOrganisationId);
    if (ngoOrg.organisationType !== 'NGO') {
      throw new Error('Selected recipient must be an approved Trust / NGO.');
    }
    if (payload.reportedAmount <= 0) {
      throw new Error('Reported amount must be greater than zero.');
    }

    const id = uid('mon');
    const rec = {
      id,
      donorOrganisationId: donorOrgId,
      ...payload,
      confirmationStatus: 'REPORTED' as const,
      confirmedAmount: null,
      ngoNote: null,
      createdAt: nowIso(),
      confirmedAt: null,
    };
    const nextState: PagirvuDemoState = {
      ...state,
      moneyDonations: [rec, ...state.moneyDonations],
      auditRecords: appendAudit(
        state,
        actorUserId,
        'MONEY_CONTRIBUTION_REPORTED',
        'MoneyDonationRecord',
        id,
        `${donorOrg.name} recorded direct external contribution of ${payload.currency} ${payload.reportedAmount} to ${ngoOrg.name}.`,
      ),
    };
    return {
      nextState,
      message: 'Direct external contribution recorded as REPORTED (awaiting NGO confirmation).',
    };
  },

  confirmOrDisputeMoney(
    state: PagirvuDemoState,
    actorUserId: string,
    recordId: string,
    status: MoneyStatus,
    confirmedAmount: number | null,
    ngoNote: string,
  ): ServiceResult {
    const rec = state.moneyDonations.find((m) => m.id === recordId);
    if (!rec) throw new Error('Money contribution record not found.');
    if (status === 'DISPUTED' && !ngoNote.trim()) {
      throw new Error('Please provide a reason when disputing a reported amount.');
    }
    if (status === 'CONFIRMED' && (!confirmedAmount || confirmedAmount <= 0)) {
      throw new Error('Confirmed amount must be greater than zero.');
    }
    const ts = nowIso();
    const updated = {
      ...rec,
      confirmationStatus: status,
      confirmedAmount: status === 'REPORTED' ? null : confirmedAmount,
      ngoNote: ngoNote.trim() || null,
      confirmedAt: ts,
    };
    const nextState: PagirvuDemoState = {
      ...state,
      moneyDonations: state.moneyDonations.map((m) => (m.id === recordId ? updated : m)),
      auditRecords: appendAudit(
        state,
        actorUserId,
        `MONEY_${status}`,
        'MoneyDonationRecord',
        recordId,
        `NGO marked direct money record ${recordId} as ${status}${
          confirmedAmount ? ` (Confirmed: ${rec.currency} ${confirmedAmount})` : ''
        }.`,
      ),
    };
    return { nextState, message: `Money contribution marked as ${status}.` };
  },

  submitContactForm(
    state: PagirvuDemoState,
    payload: { name: string; email: string; organisationName: string; subject: string; message: string },
  ): ServiceResult {
    const entry = {
      id: uid('contact'),
      ...payload,
      submittedAt: nowIso(),
    };
    return {
      nextState: {
        ...state,
        contactSubmissions: [entry, ...state.contactSubmissions],
      },
      message: 'Your inquiry has been submitted (simulated prototype confirmation).',
    };
  },

  changeDemoPassword(state: PagirvuDemoState, actorUserId: string): ServiceResult {
    const ts = nowIso();
    const nextState: PagirvuDemoState = {
      ...state,
      users: state.users.map((u) =>
        u.id === actorUserId ? { ...u, mustChangePassword: false, updatedAt: ts } : u,
      ),
      auditRecords: appendAudit(
        state,
        actorUserId,
        'PASSWORD_CHANGED',
        'User',
        actorUserId,
        'Authenticated user updated account password (simulated security action).',
      ),
    };
    return { nextState, message: 'Password updated successfully (simulated).' };
  },
};
