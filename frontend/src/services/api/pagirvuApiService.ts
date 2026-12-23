import { collectVisitorDevicePayload } from '../../utils/visitorDevice';
import {
  DocumentType,
  FoodType,
  GoodsCategory,
  GoodsCondition,
  GoodsUnit,
  MealCategory,
  MoneyStatus,
  OrganisationStatus,
  OrganisationType,
  ProviderClassification,
  ServingArrangement,
} from '../../types';
import {
  apiRequest,
  clearAuthSession,
  getAuthSession,
  saveAuthSession,
} from './apiClient';
import {
  BackendWorkspaceSyncDto,
  mapServingMethodToBackend,
  mapWorkspaceToFrontendState,
} from './apiMappers';

export interface PublicSummaryDto {
  verifiedProvidersCount: number;
  verifiedNgosCount: number;
  totalFoodServingsShared: number;
  totalGoodsUnitsDonated: number;
  confirmedMoneyTotal: number;
}

export interface ServerTimeDto {
  epochMs: number;
  isoIst: string;
  istDate: string;
  timeZone: string;
  offsetLabel: string;
}

export interface LoginResponseDto {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    role: 'PROVIDER' | 'NGO' | 'ADMIN' | 'MANAGER_OWNER';
    accountStatus: string;
  };
  registrationNotice?: string | null;
}

export interface PublicAuthConfigDto {
  googleLoginEnabled: boolean;
  googleClientId: string | null;
}

export interface GooglePrefillDto {
  email: string;
  fullName: string;
  pictureUrl?: string | null;
}

export interface GoogleAuthResult {
  authenticated: boolean;
  auth: LoginResponseDto | null;
  googlePrefill: GooglePrefillDto | null;
  notice: string | null;
}

export interface RegisterOrganisationPayload {
  organisationType: OrganisationType;
  orgName: string;
  registrationNumber: string;
  address: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  offersFood: boolean;
  offersGoods: boolean;
  providerClassification: ProviderClassification | null;
  contactEmail: string;
  contactPhone: string;
  contactPerson: string;
  fullName: string;
  loginEmail: string;
  userPhone: string;
  password?: string;
  googleIdToken?: string;
  emailVerificationToken?: string;
  isEventIndividual?: boolean;
  eventName?: string;
  eventDate?: string;
  eventLocation?: string;
  acceptsMoneyDonations?: boolean;
  bankName?: string;
  branchName?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  upiId?: string;
  upiQrFile?: File | null;
  officialDonationInstructions?: string;
  submitForReview?: boolean;
  documents: {
    documentType: DocumentType;
    customDocumentLabel?: string;
    file: File;
  }[];
}

export class PartialRegistrationUploadError extends Error {
  readonly redirectPath: string;

  constructor(message: string, redirectPath: string) {
    super(message);
    this.name = 'PartialRegistrationUploadError';
    this.redirectPath = redirectPath;
  }
}

function toIstIsoString(input: string): string {
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return `${trimmed.length === 16 ? `${trimmed}:00` : trimmed}+05:30`;
  }
  return new Date(trimmed).toISOString();
}

export const pagirvuApiService = {
  async fetchPublicSummary(): Promise<PublicSummaryDto> {
    return apiRequest<PublicSummaryDto>('/public/summary', { skipAuth: true });
  },

  async fetchServerTime(): Promise<ServerTimeDto> {
    return apiRequest<ServerTimeDto>('/public/time', { skipAuth: true });
  },

  async recordVisitorEntry(): Promise<void> {
    try {
      const device = await collectVisitorDevicePayload();
      await apiRequest<void>('/public/visit', {
        method: 'POST',
        skipAuth: true,
        keepalive: true,
        body: JSON.stringify(device),
      });
    } catch {
      // Silent background telemetry; never surface network errors to visitors
    }
  },

  async fetchWorkspaceState() {
    const sync = await apiRequest<BackendWorkspaceSyncDto>('/workspace/sync');
    return mapWorkspaceToFrontendState(sync);
  },

  async fetchPublicAuthConfig(): Promise<PublicAuthConfigDto> {
    return apiRequest<PublicAuthConfigDto>('/public/auth-config', { skipAuth: true });
  },

  async loginWithGoogle(idToken: string): Promise<GoogleAuthResult> {
    const data = await apiRequest<GoogleAuthResult>('/auth/google', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ idToken }),
    });
    if (data.authenticated && data.auth) {
      saveAuthSession({
        accessToken: data.auth.accessToken,
        refreshToken: data.auth.refreshToken,
        userId: data.auth.user.id,
        email: data.auth.user.email,
        role: data.auth.user.role,
      });
    }
    return data;
  },

  async login(email: string, password: string): Promise<LoginResponseDto> {
    const data = await apiRequest<LoginResponseDto>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: email.trim(), password }),
    });
    saveAuthSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      userId: data.user.id,
      email: data.user.email,
      role: data.user.role,
    });
    return data;
  },

  async logout(): Promise<void> {
    const session = getAuthSession();
    try {
      if (session?.refreshToken) {
        await apiRequest<void>('/auth/logout', {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        });
      }
    } catch {
      // Ignore logout network error and clear local session anyway
    } finally {
      window.google?.accounts?.id?.disableAutoSelect?.();
      clearAuthSession();
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<string> {
    await apiRequest<void>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return 'Account password updated successfully.';
  },

  async requestPasswordReset(email: string): Promise<string> {
    const data = await apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: email.trim() }),
    });
    return data.message;
  },

  async resetPassword(token: string, newPassword: string): Promise<string> {
    const data = await apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ token: token.trim(), newPassword }),
    });
    return data.message;
  },

  async sendRegistrationEmailOtp(email: string): Promise<string> {
    const data = await apiRequest<{ message: string }>('/auth/register/send-email-otp', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: email.trim() }),
    });
    return data.message;
  },

  async verifyRegistrationEmailOtp(
    email: string,
    otpCode: string,
  ): Promise<{ verifiedEmail: string; verificationToken: string; message: string }> {
    return apiRequest<{ verifiedEmail: string; verificationToken: string; message: string }>(
      '/auth/register/verify-email-otp',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email: email.trim(), otpCode: otpCode.trim() }),
      },
    );
  },

  async submitContactForm(payload: {
    name: string;
    email: string;
    organisationName: string;
    subject: string;
    message: string;
  }): Promise<string> {
    await apiRequest('/public/contact', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
    return 'Message submitted successfully.';
  },

  async registerOrganisation(payload: RegisterOrganisationPayload): Promise<{
    auth: LoginResponseDto;
    message: string;
  }> {
    let auth: LoginResponseDto;

    if (payload.organisationType === 'PROVIDER') {
      const isEvent = payload.providerClassification === 'EVENT_BASED' || Boolean(payload.isEventIndividual);
      const body: Record<string, unknown> = {
        fullName: payload.fullName.trim(),
        email: payload.loginEmail.trim(),
        phoneNumber: payload.userPhone.trim(),
        ...(payload.password ? { password: payload.password } : {}),
        ...(payload.googleIdToken ? { googleIdToken: payload.googleIdToken } : {}),
        ...(payload.emailVerificationToken ? { emailVerificationToken: payload.emailVerificationToken } : {}),
        providerClassification: payload.providerClassification ?? 'REGULAR',
        offersFood: payload.offersFood,
        offersGoods: payload.offersGoods,
        individualOrganizer: isEvent,
        districtName: payload.city.trim(),
        identityDeclarationAccepted: isEvent ? true : undefined,
        submitForReview: payload.submitForReview ?? true,
        ...(typeof payload.latitude === 'number' && typeof payload.longitude === 'number'
          ? { latitude: payload.latitude, longitude: payload.longitude }
          : {}),
      };

      if (isEvent) {
        body.eventOrganiserDetails = {
          organizerName: payload.fullName.trim(),
          email: payload.loginEmail.trim(),
          phoneNumber: payload.userPhone.trim(),
          eventName: payload.eventName?.trim(),
          eventDate: payload.eventDate,
          eventLocation: payload.eventLocation?.trim(),
          districtName: payload.city.trim(),
        };
      } else {
        body.providerName = payload.orgName.trim();
        body.registrationNumber = payload.registrationNumber.trim();
        body.contactEmail = payload.contactEmail.trim();
        body.contactPhone = payload.contactPhone.trim();
        body.address = payload.address.trim();
      }

      auth = await apiRequest<LoginResponseDto>('/auth/register/provider', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(body),
      });
    } else {
      const body: Record<string, unknown> = {
        fullName: payload.fullName.trim(),
        email: payload.loginEmail.trim(),
        phoneNumber: payload.userPhone.trim(),
        ...(payload.password ? { password: payload.password } : {}),
        ...(payload.googleIdToken ? { googleIdToken: payload.googleIdToken } : {}),
        ...(payload.emailVerificationToken ? { emailVerificationToken: payload.emailVerificationToken } : {}),
        trustName: payload.orgName.trim(),
        contactPerson: payload.contactPerson.trim() || payload.fullName.trim(),
        contactEmail: payload.contactEmail.trim() || payload.loginEmail.trim(),
        contactPhone: payload.contactPhone.trim() || payload.userPhone.trim(),
        districtName: payload.city.trim(),
        address: payload.address.trim(),
        ...(typeof payload.latitude === 'number' && typeof payload.longitude === 'number'
          ? { latitude: payload.latitude, longitude: payload.longitude }
          : {}),
        registrationDetails: payload.registrationNumber.trim(),
        acceptsMoneyDonations: Boolean(payload.acceptsMoneyDonations),
        submitForReview: payload.submitForReview ?? true,
        paymentDetails:
          payload.acceptsMoneyDonations && payload.bankName
            ? {
                bankName: payload.bankName.trim(),
                branchName: payload.branchName?.trim() ?? '',
                accountHolderName: payload.accountHolderName?.trim() ?? payload.orgName.trim(),
                accountNumber: payload.accountNumber?.trim() ?? '',
                ifscCode: payload.ifscCode?.trim().toUpperCase() ?? '',
                upiId: payload.upiId?.trim() ?? '',
                paymentInstructions: payload.officialDonationInstructions?.trim() ?? '',
              }
            : undefined,
      };

      auth = await apiRequest<LoginResponseDto>('/auth/register/ngo', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(body),
      });
    }

    saveAuthSession({
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
      userId: auth.user.id,
      email: auth.user.email,
      role: auth.user.role,
    });

    const uploadTasks: Promise<unknown>[] = [];

    if (payload.organisationType === 'NGO' && payload.acceptsMoneyDonations && payload.upiQrFile) {
      const qrForm = new FormData();
      qrForm.append('file', payload.upiQrFile);
      uploadTasks.push(
        apiRequest('/ngos/me/payment-qr', {
          method: 'POST',
          body: qrForm,
        }),
      );
    }

    for (const doc of payload.documents) {
      const fd = new FormData();
      fd.append('documentType', doc.documentType);
      if (doc.customDocumentLabel) {
        fd.append('customDocumentLabel', doc.customDocumentLabel);
      }
      fd.append('submitForReview', String(payload.submitForReview ?? true));
      fd.append('file', doc.file);
      const endpoint =
        payload.organisationType === 'NGO' ? '/ngos/me/documents' : '/providers/me/documents';
      uploadTasks.push(
        apiRequest(endpoint, {
          method: 'POST',
          body: fd,
        }),
      );
    }

    if (uploadTasks.length > 0) {
      try {
        await Promise.all(uploadTasks);
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'File upload failed.';
        const profilePath =
          payload.organisationType === 'PROVIDER' ? '/provider/profile' : '/ngo/profile';
        throw new PartialRegistrationUploadError(
          `Your account was created, but an attachment failed to upload (${detail}). Upload it from Organisation Profile to complete verification.`,
          profilePath,
        );
      }
    }

    return {
      auth,
      message:
        auth.registrationNotice ||
        'Registration submitted with Pending verification status.',
    };
  },

  async updateOrganisationProfile(
    orgType: OrganisationType,
    data: {
      name: string;
      registrationNumber: string;
      address: string;
      city: string;
      latitude?: number | null;
      longitude?: number | null;
      clearCoordinates?: boolean;
      offersFood: boolean;
      offersGoods: boolean;
      providerClassification: ProviderClassification | null;
      contactEmail: string;
      contactPhone: string;
      contactPerson: string;
      acceptsMoneyDonations?: boolean;
      bankName?: string;
      branchName?: string;
      accountHolderName?: string;
      accountNumber?: string;
      ifscCode?: string;
      upiId?: string;
      upiQrFile?: File | null;
      officialDonationInstructions?: string;
      expectReverification?: boolean;
    },
  ): Promise<string> {
    let returnedStatus: string | undefined;
    if (orgType === 'PROVIDER') {
      const updated = await apiRequest<{ verificationStatus?: string }>('/providers/me', {
        method: 'PUT',
        body: JSON.stringify({
          providerName: data.name.trim(),
          providerClassification: data.providerClassification || null,
          offersFood: data.offersFood,
          offersGoods: data.offersGoods,
          registrationNumber: data.registrationNumber.trim(),
          contactEmail: data.contactEmail.trim(),
          contactPhone: data.contactPhone.trim(),
          districtName: data.city.trim(),
          address: data.address.trim(),
          ...(data.clearCoordinates
            ? { clearCoordinates: true }
            : typeof data.latitude === 'number' && typeof data.longitude === 'number'
              ? { latitude: data.latitude, longitude: data.longitude }
              : {}),
        }),
      });
      returnedStatus = updated?.verificationStatus;
    } else {
      const updated = await apiRequest<{ verificationStatus?: string }>('/ngos/me', {
        method: 'PUT',
        body: JSON.stringify({
          trustName: data.name.trim(),
          contactPerson: data.contactPerson.trim(),
          contactEmail: data.contactEmail.trim(),
          contactPhone: data.contactPhone.trim(),
          districtName: data.city.trim(),
          address: data.address.trim(),
          ...(data.clearCoordinates
            ? { clearCoordinates: true }
            : typeof data.latitude === 'number' && typeof data.longitude === 'number'
              ? { latitude: data.latitude, longitude: data.longitude }
              : {}),
          registrationDetails: data.registrationNumber.trim(),
          acceptsMoneyDonations: data.acceptsMoneyDonations,
        }),
      });
      returnedStatus = updated?.verificationStatus;
      const followUps: Promise<unknown>[] = [];
      if (data.acceptsMoneyDonations && data.bankName && data.accountNumber && !data.accountNumber.includes('*')) {
        followUps.push(
          apiRequest('/ngos/me/payment-details', {
            method: 'PUT',
            body: JSON.stringify({
              bankName: data.bankName.trim(),
              branchName: data.branchName?.trim() ?? '',
              accountHolderName: data.accountHolderName?.trim() ?? data.name.trim(),
              accountNumber: data.accountNumber.trim(),
              ifscCode: data.ifscCode?.trim().toUpperCase() ?? '',
              upiId: data.upiId?.trim() ?? '',
              paymentInstructions: data.officialDonationInstructions?.trim() ?? '',
            }),
          }),
        );
      }
      if (data.acceptsMoneyDonations && data.upiQrFile) {
        const qrForm = new FormData();
        qrForm.append('file', data.upiQrFile);
        followUps.push(
          apiRequest('/ngos/me/payment-qr', {
            method: 'POST',
            body: qrForm,
          }),
        );
      }
      if (followUps.length > 0) {
        await Promise.all(followUps);
      }
    }
    if (data.expectReverification && returnedStatus === 'PENDING') {
      return 'Profile updated and sent to Admin Verification Queue (Pending).';
    }
    return 'Profile details updated successfully.';
  },

  async uploadDocument(
    orgType: OrganisationType,
    documentType: DocumentType,
    file: File,
    customDocumentLabel?: string,
    replaceDocumentId?: string,
    submitForReview = true,
  ): Promise<string> {
    const fd = new FormData();
    fd.append('documentType', documentType);
    if (customDocumentLabel) {
      fd.append('customDocumentLabel', customDocumentLabel);
    }
    if (replaceDocumentId) {
      fd.append('replaceDocumentId', replaceDocumentId);
    }
    fd.append('submitForReview', String(submitForReview));
    fd.append('file', file);
    const endpoint = orgType === 'NGO' ? '/ngos/me/documents' : '/providers/me/documents';
    await apiRequest(endpoint, { method: 'POST', body: fd });
    return replaceDocumentId
      ? 'Previous document marked superseded and replacement uploaded (status Pending).'
      : 'Verification document uploaded securely (status remains Pending).';
  },

  async submitForReview(orgType: OrganisationType): Promise<string> {
    const endpoint = orgType === 'NGO' ? '/ngos/me/submit-for-review' : '/providers/me/submit-for-review';
    await apiRequest(endpoint, { method: 'POST' });
    return 'Application submitted to Admin Verification Queue.';
  },

  async adminVerifyDecision(
    orgType: OrganisationType,
    orgId: string,
    decision: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED',
    reason: string,
  ): Promise<string> {
    if (orgType === 'PROVIDER') {
      if (decision === 'UNDER_REVIEW') {
        await apiRequest(`/admin/verifications/${orgId}/under-review`, { method: 'POST' });
        return 'Provider verification status moved to Under Review.';
      }
      if (decision === 'APPROVED') {
        await apiRequest(`/admin/verifications/${orgId}/approve`, {
          method: 'POST',
          body: JSON.stringify({ reason: reason || 'Documents verified by Admin' }),
        });
        return 'Provider verification approved successfully.';
      }
      await apiRequest(`/admin/verifications/${orgId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      return 'Provider verification rejected with reason recorded.';
    } else {
      await apiRequest(`/admin/ngos/${orgId}/review`, {
        method: 'POST',
        body: JSON.stringify({
          verificationStatus: decision === 'APPROVED' ? 'VERIFIED' : decision,
          rejectionReason: decision === 'REJECTED' ? reason : null,
        }),
      });
      return `NGO verification updated to ${decision}.`;
    }
  },

  async adminUpdateUserStatus(
    userId: string,
    status: OrganisationStatus,
    reason: string,
  ): Promise<string> {
    await apiRequest(`/admin/users/${userId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ accountStatus: status, reason }),
    });
    return `Account status updated to ${status}.`;
  },

  async managerCreateAdmin(data: {
    fullName: string;
    email: string;
    phoneNumber: string;
    password?: string;
  googleIdToken?: string;
  emailVerificationToken?: string;
  }): Promise<string> {
    await apiRequest('/manager/admins', {
      method: 'POST',
      body: JSON.stringify({
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phoneNumber: data.phoneNumber.trim(),
        password: data.password,
      }),
    });
    return 'Admin account created successfully.';
  },

  async managerUpdateAdmin(
    adminId: string,
    data: { fullName: string; phoneNumber: string },
  ): Promise<string> {
    await apiRequest(`/manager/admins/${adminId}`, {
      method: 'PUT',
      body: JSON.stringify({
        fullName: data.fullName.trim(),
        phoneNumber: data.phoneNumber.trim(),
      }),
    });
    return 'Admin account updated successfully.';
  },

  async managerUpdateAdminStatus(
    adminId: string,
    status: OrganisationStatus,
    reason: string,
  ): Promise<string> {
    await apiRequest(`/manager/admins/${adminId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ accountStatus: status, reason }),
    });
    return `Admin account status updated to ${status}.`;
  },

  async createFoodOffer(data: {
    foodName: string;
    description: string;
    servingArrangement: ServingArrangement;
    servingArrangementOther?: string;
    foodType: FoodType;
    mealCategory: MealCategory;
    estimatedServings: number;
    preparationDatetime: string;
    lastConsumptionDatetime: string;
    deliveryTime: string;
    location: string;
    district: string;
    latitude?: number | null;
    longitude?: number | null;
    allowCrossDistrict?: boolean;
    maxTransportDistanceKm?: number | null;
    safetyDeclarationAccepted: boolean;
  }): Promise<string> {
    await apiRequest('/donations/food', {
      method: 'POST',
      body: JSON.stringify({
        title: data.foodName.trim(),
        description: data.description.trim(),
        foodType: data.foodType,
        mealCategory: data.mealCategory,
        preparationPackagingDescription: data.description.trim(),
        servingMethod: mapServingMethodToBackend(data.servingArrangement),
        otherServingDescription:
          data.servingArrangement === 'OTHER' ? data.servingArrangementOther?.trim() : undefined,
        servingsCount: Number(data.estimatedServings),
        preparationDatetime: toIstIsoString(data.preparationDatetime),
        bestBeforeDatetime: toIstIsoString(data.lastConsumptionDatetime),
        availableUntil: data.deliveryTime ? toIstIsoString(data.deliveryTime) : undefined,
        unservedHumanConsumableConfirmed: data.safetyDeclarationAccepted,
        districtName: data.district.trim(),
        pickupAddress: data.location.trim(),
        ...(typeof data.latitude === 'number' && typeof data.longitude === 'number'
          ? { latitude: data.latitude, longitude: data.longitude }
          : {}),
        allowCrossDistrict: Boolean(data.allowCrossDistrict),
        maxTransportDistanceKm: data.allowCrossDistrict
          ? Number(data.maxTransportDistanceKm)
          : undefined,
      }),
    });
    return 'Food donation published successfully.';
  },

  async updateFoodOffer(
    donationId: string,
    updates: {
      status?: 'CLOSED';
      foodName?: string;
      description?: string;
      totalQuantity?: number;
      servingArrangement?: ServingArrangement;
      servingArrangementOther?: string;
      preparationDatetime?: string;
      lastConsumptionDatetime?: string;
      deliveryTime?: string;
      location?: string;
      latitude?: number | null;
      longitude?: number | null;
      clearCoordinates?: boolean;
      allowCrossDistrict?: boolean;
      maxTransportDistanceKm?: number | null;
    },
  ): Promise<string> {
    if (updates.status === 'CLOSED') {
      await apiRequest(`/donations/${donationId}/close`, { method: 'POST' });
      return 'Food donation listing closed.';
    }
    await apiRequest(`/donations/food/${donationId}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: updates.foodName,
        description: updates.description,
        preparationPackagingDescription: updates.description,
        servingsCount: updates.totalQuantity,
        servingMethod: updates.servingArrangement
          ? mapServingMethodToBackend(updates.servingArrangement)
          : undefined,
        otherServingDescription:
          updates.servingArrangement === 'OTHER'
            ? updates.servingArrangementOther
            : updates.servingArrangement
              ? ''
              : undefined,
        preparationDatetime: updates.preparationDatetime
          ? toIstIsoString(updates.preparationDatetime)
          : undefined,
        bestBeforeDatetime: updates.lastConsumptionDatetime
          ? toIstIsoString(updates.lastConsumptionDatetime)
          : undefined,
        availableUntil: updates.deliveryTime
          ? toIstIsoString(updates.deliveryTime)
          : undefined,
        pickupAddress: updates.location?.trim() || undefined,
        ...(updates.clearCoordinates
          ? { clearCoordinates: true }
          : typeof updates.latitude === 'number' && typeof updates.longitude === 'number'
            ? { latitude: updates.latitude, longitude: updates.longitude }
            : {}),
        allowCrossDistrict: updates.allowCrossDistrict,
        maxTransportDistanceKm: updates.allowCrossDistrict
          ? updates.maxTransportDistanceKm
          : undefined,
      }),
    });
    return 'Food donation updated successfully.';
  },

  async createGoodsOffer(data: {
    itemName: string;
    category: GoodsCategory;
    description: string;
    condition: GoodsCondition;
    totalQuantity: number;
    quantityUnit: GoodsUnit;
    availabilityDate: string;
    location: string;
    district: string;
  }): Promise<string> {
    await apiRequest('/donations/goods', {
      method: 'POST',
      body: JSON.stringify({
        title: data.itemName.trim(),
        description: data.description.trim(),
        category: data.category,
        itemCondition: data.condition,
        totalQuantity: Number(data.totalQuantity),
        quantityUnit: data.quantityUnit,
        availabilityDate: data.availabilityDate,
        districtName: data.district.trim(),
        pickupAddress: data.location.trim(),
      }),
    });
    return 'Goods donation published successfully.';
  },

  async updateGoodsOffer(
    donationId: string,
    updates: {
      status?: 'CLOSED';
      itemName?: string;
      description?: string;
      totalQuantity?: number;
      availabilityDate?: string;
      location?: string;
    },
  ): Promise<string> {
    if (updates.status === 'CLOSED') {
      await apiRequest(`/donations/${donationId}/close`, { method: 'POST' });
      return 'Goods donation listing closed.';
    }
    await apiRequest(`/donations/goods/${donationId}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: updates.itemName,
        description: updates.description,
        totalQuantity: updates.totalQuantity,
        availabilityDate: updates.availabilityDate,
        pickupAddress: updates.location,
      }),
    });
    return 'Goods donation updated successfully.';
  },

  async createFoodOrGoodsRequirement(data: {
    donationType: 'FOOD' | 'GOODS';
    title: string;
    mealCategory?: MealCategory;
    goodsCategory?: GoodsCategory;
    description?: string;
    requiredQuantity: number;
    estimatedPeople?: number;
    quantityUnit: string;
    requiredDate: string;
    location: string;
    notes?: string;
  }): Promise<string> {
    await apiRequest('/requirements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return 'NGO requirement published successfully.';
  },

  async closeRequirement(reqId: string): Promise<string> {
    await apiRequest(`/requirements/${reqId}/close`, { method: 'POST' });
    return 'Requirement closed.';
  },

  async createDonationRequest(data: {
    donationId: string;
    requestedQuantity: number;
    requestMessage?: string;
    requirementId?: string;
  }): Promise<string> {
    await apiRequest(`/donations/${data.donationId}/requests`, {
      method: 'POST',
      body: JSON.stringify({
        requestedQuantity: data.requestedQuantity,
        requestMessage: data.requestMessage,
        requirementId: data.requirementId || undefined,
      }),
    });
    return 'Donation request submitted successfully.';
  },

  async respondToRequirement(
    requirementId: string,
    data: { donationId: string; proposedQuantity: number; note?: string },
  ): Promise<string> {
    await apiRequest(`/requirements/${requirementId}/respond`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return 'Offer response sent to NGO successfully.';
  },

  async decideRequest(
    requestId: string,
    actorRole: 'PROVIDER' | 'NGO',
    decision: 'ACCEPT' | 'REJECT' | 'PROPOSE_REVISION' | 'CANCEL',
    revisedQuantity?: number,
    note?: string,
  ): Promise<string> {
    if (decision === 'CANCEL') {
      await apiRequest(`/requests/${requestId}/cancel`, { method: 'POST' });
      return 'Donation request cancelled.';
    }
    if (actorRole === 'PROVIDER') {
      if (decision === 'ACCEPT') {
        await apiRequest(`/requests/${requestId}/accept`, {
          method: 'POST',
          body: JSON.stringify({ responseMessage: note || 'Accepted' }),
        });
        return 'Request accepted and servings/quantity allocated.';
      }
      if (decision === 'REJECT') {
        await apiRequest(`/requests/${requestId}/reject`, {
          method: 'POST',
          body: JSON.stringify({ responseMessage: note || 'Declined' }),
        });
        return 'Request rejected.';
      }
      await apiRequest(`/requests/${requestId}/propose-revision`, {
        method: 'POST',
        body: JSON.stringify({
          revisedQuantity,
          responseMessage: note || 'Proposed revised quantity',
        }),
      });
      return 'Revised quantity proposal sent to NGO.';
    } else {
      if (decision === 'ACCEPT') {
        await apiRequest(`/requests/${requestId}/ngo-accept`, {
          method: 'POST',
          body: JSON.stringify({ responseMessage: note || 'Accepted by NGO' }),
        });
        return 'Proposal accepted by NGO and quantity allocated.';
      }
      await apiRequest(`/requests/${requestId}/ngo-reject`, {
        method: 'POST',
        body: JSON.stringify({ responseMessage: note || 'Declined by NGO' }),
      });
      return 'Proposal declined by NGO.';
    }
  },

  async createHandoverBatch(data: {
    donationRequestId: string;
    batchLabel: string;
    quantitySent: number;
    pickupContact: string;
    conditionNote?: string;
  }): Promise<string> {
    await apiRequest('/deliveries/handover', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return 'Handover batch recorded and dispatched successfully.';
  },

  async confirmHandoverReceipt(
    deliveryId: string,
    data: {
      quantityReceived: number;
      conditionNote?: string;
      discrepancyFlagged: boolean;
      discrepancyResolutionNote?: string;
    },
  ): Promise<string> {
    await apiRequest(`/deliveries/${deliveryId}/confirm-receipt`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return 'Receipt confirmation saved successfully.';
  },

  async createDistributionRecord(data: {
    deliveryId: string;
    distributedQuantity: number;
    distributionDate: string;
    beneficiarySummary: string;
    notes?: string;
  }): Promise<string> {
    await apiRequest('/distributions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return 'Beneficiary distribution logged successfully.';
  },

  async recordMoneyDonation(data: {
    ngoId: string;
    reportedAmount: number;
    contributionDate: string;
    referenceNote: string;
    donorNote?: string;
  }): Promise<string> {
    await apiRequest('/money-donations', {
      method: 'POST',
      body: JSON.stringify({ ...data, currency: 'INR' }),
    });
    return 'External financial transfer record saved successfully.';
  },

  async decideMoneyDonation(
    moneyId: string,
    status: MoneyStatus,
    confirmedAmount: number,
    ngoNote: string,
  ): Promise<string> {
    const endpoint =
      status === 'CONFIRMED'
        ? `/money-donations/${moneyId}/confirm`
        : `/money-donations/${moneyId}/dispute`;
    await apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify({ confirmedAmount, ngoNote }),
    });
    return `Money contribution marked as ${status}.`;
  },
};
