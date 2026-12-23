import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ApiHttpError,
  clearAuthSession,
  getAuthSession,
} from '../services/api/apiClient';
import { EMPTY_LIVE_STATE } from '../services/api/apiMappers';
import {
  pagirvuApiService,
  PublicSummaryDto,
} from '../services/api/pagirvuApiService';
import {
  DocumentType,
  Organisation,
  OrganisationType,
  PagirvuDemoState,
  ProviderClassification,
  User,
} from '../types';
import {
  EMPTY_TRUST_PAYMENT_VALUES,
  TrustPaymentFormValues,
} from '../components/common/TrustPaymentFieldsSection';
import { UploadedPreviewFile } from '../utils/qrUpload';
import { syncServerTime } from '../utils/serverTime';
import { trText } from './LanguageContext';
import { useToast } from './ToastContext';

export interface RegistrationOnboardingDraft {
  step: 1 | 2 | 3;
  organisationType: OrganisationType;
  googleAccount: { email: string; fullName: string; idToken: string } | null;
  emailVerification: { email: string; token: string } | null;
  password: string;
  confirmPassword: string;
  orgName: string;
  registrationNumber: string;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  addressAutoDetected: boolean;
  contactEmail: string;
  contactPhone: string;
  fullName: string;
  loginEmail: string;
  userPhone: string;
  offersFood: boolean;
  offersGoods: boolean;
  providerClassification: ProviderClassification | '';
  eventName: string;
  eventDate: string;
  eventLocation: string;
  aadhaarDoc: UploadedPreviewFile | null;
  panDoc: UploadedPreviewFile | null;
  photoDoc: UploadedPreviewFile | null;
  identityDeclarationAccepted: boolean;
  docType: DocumentType;
  customDocLabel: string;
  selectedFile: {
    fileName: string;
    contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
    fileSizeBytes: number;
    rawFile?: File;
  } | null;
  submitImmediately: boolean;
  acceptsMoneyDonations: boolean;
  trustPayment: TrustPaymentFormValues;
}

const REG_DRAFT_STORAGE_KEY = 'pagirvu_onboarding_draft_v1';

function loadStoredRegistrationDraft(): RegistrationOnboardingDraft | null {
  if (typeof window === 'undefined') return null;
  if (getAuthSession()) {
    try {
      window.sessionStorage.removeItem(REG_DRAFT_STORAGE_KEY);
    } catch {
      // ignore storage access issues
    }
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(REG_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RegistrationOnboardingDraft>;
    if (!parsed || (parsed.step !== 1 && parsed.step !== 2 && parsed.step !== 3)) {
      return null;
    }
    const hasGoogle = Boolean(parsed.googleAccount?.idToken && parsed.googleAccount?.email);
    const hasEmailOtp = Boolean(parsed.emailVerification?.token && parsed.emailVerification?.email);
    if (!hasGoogle && !hasEmailOtp) {
      return null;
    }
    return {
      step: parsed.step,
      organisationType: parsed.organisationType === 'NGO' ? 'NGO' : 'PROVIDER',
      googleAccount: parsed.googleAccount ?? null,
      emailVerification: parsed.emailVerification ?? null,
      password: '',
      confirmPassword: '',
      orgName: typeof parsed.orgName === 'string' ? parsed.orgName : '',
      registrationNumber: typeof parsed.registrationNumber === 'string' ? parsed.registrationNumber : '',
      address: typeof parsed.address === 'string' ? parsed.address : '',
      city: typeof parsed.city === 'string' && parsed.city ? parsed.city : 'Chennai',
      latitude: typeof parsed.latitude === 'number' ? parsed.latitude : null,
      longitude: typeof parsed.longitude === 'number' ? parsed.longitude : null,
      addressAutoDetected: Boolean(parsed.addressAutoDetected),
      contactEmail: typeof parsed.contactEmail === 'string' ? parsed.contactEmail : '',
      contactPhone: typeof parsed.contactPhone === 'string' ? parsed.contactPhone : '',
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
      loginEmail: typeof parsed.loginEmail === 'string' ? parsed.loginEmail : '',
      userPhone: typeof parsed.userPhone === 'string' ? parsed.userPhone : '',
      offersFood: parsed.offersFood !== false,
      offersGoods: Boolean(parsed.offersGoods),
      providerClassification:
        parsed.providerClassification === 'REGULAR' ||
        parsed.providerClassification === 'EVENT_BASED' ||
        parsed.providerClassification === 'GOODS_ONLY' ||
        parsed.providerClassification === 'BOTH' ||
        parsed.providerClassification === ''
          ? parsed.providerClassification
          : 'REGULAR',
      eventName: typeof parsed.eventName === 'string' ? parsed.eventName : '',
      eventDate: typeof parsed.eventDate === 'string' ? parsed.eventDate : '',
      eventLocation: typeof parsed.eventLocation === 'string' ? parsed.eventLocation : '',
      aadhaarDoc: null,
      panDoc: null,
      photoDoc: null,
      identityDeclarationAccepted: Boolean(parsed.identityDeclarationAccepted),
      docType:
        parsed.docType === 'TRUST_NGO_REGISTRATION' ||
        parsed.docType === 'FSSAI_LICENSE' ||
        parsed.docType === 'OTHER' ||
        parsed.docType === 'ORG_REGISTRATION'
          ? parsed.docType
          : 'ORG_REGISTRATION',
      customDocLabel: typeof parsed.customDocLabel === 'string' ? parsed.customDocLabel : '',
      selectedFile: null,
      submitImmediately: parsed.submitImmediately !== false,
      acceptsMoneyDonations: Boolean(parsed.acceptsMoneyDonations),
      trustPayment: parsed.trustPayment
        ? {
            ...EMPTY_TRUST_PAYMENT_VALUES,
            ...parsed.trustPayment,
            upiQrCodeDataUrl: '',
            upiQrFile: null,
          }
        : EMPTY_TRUST_PAYMENT_VALUES,
    };
  } catch {
    return null;
  }
}

function persistRegistrationDraft(draft: RegistrationOnboardingDraft | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!draft) {
      window.sessionStorage.removeItem(REG_DRAFT_STORAGE_KEY);
      return;
    }
    const sanitized: Partial<RegistrationOnboardingDraft> = {
      ...draft,
      password: '',
      confirmPassword: '',
      aadhaarDoc: null,
      panDoc: null,
      photoDoc: null,
      selectedFile: null,
      trustPayment: {
        ...draft.trustPayment,
        upiQrCodeDataUrl: '',
        upiQrFile: null,
      },
    };
    window.sessionStorage.setItem(REG_DRAFT_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export interface ServiceResult {
  ok: boolean;
  message: string;
  state: PagirvuDemoState;
}

interface DemoAppContextValue {
  state: PagirvuDemoState;
  currentUser: User | null;
  currentOrganisation: Organisation | null;
  publicSummary: PublicSummaryDto;
  isInitializing: boolean;
  isSyncing: boolean;
  sessionError: string | null;
  onboardingInProgress: boolean;
  registrationDraft: RegistrationOnboardingDraft | null;
  setRegistrationDraft: React.Dispatch<React.SetStateAction<RegistrationOnboardingDraft | null>>;
  clearRegistrationDraft: () => void;
  runAction: (fn: (s: PagirvuDemoState) => ServiceResult) => boolean;
  runAsyncAction: (fn: () => Promise<string>, options?: { skipSync?: boolean }) => Promise<boolean>;
  refreshWorkspace: () => Promise<PagirvuDemoState | null>;
  logoutSession: () => Promise<void>;
  resetDemoData: () => void;
}

const DEFAULT_SUMMARY: PublicSummaryDto = {
  verifiedProvidersCount: 0,
  verifiedNgosCount: 0,
  totalFoodServingsShared: 0,
  totalGoodsUnitsDonated: 0,
  confirmedMoneyTotal: 0,
};

const DemoAppContext = createContext<DemoAppContextValue | undefined>(undefined);
let visitorTrackedInPage = false;

export const DemoAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PagirvuDemoState>(EMPTY_LIVE_STATE);
  const [publicSummary, setPublicSummary] = useState<PublicSummaryDto>(DEFAULT_SUMMARY);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => Boolean(getAuthSession()));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [registrationDraft, setRegistrationDraft] = useState<RegistrationOnboardingDraft | null>(
    () => loadStoredRegistrationDraft(),
  );
  const { addToast } = useToast();

  useEffect(() => {
    persistRegistrationDraft(registrationDraft);
  }, [registrationDraft]);

  const clearRegistrationDraft = useCallback(() => {
    setRegistrationDraft(null);
    persistRegistrationDraft(null);
  }, []);

  const refreshPublicSummary = useCallback(async () => {
    try {
      const [summary, serverTime] = await Promise.all([
        pagirvuApiService.fetchPublicSummary(),
        pagirvuApiService.fetchServerTime().catch(() => null),
      ]);
      setPublicSummary(summary);
      if (serverTime) {
        syncServerTime(serverTime.epochMs);
      }
    } catch {
      // Keep default zeros if backend is starting up
    }
  }, []);

  const refreshWorkspace = useCallback(async (): Promise<PagirvuDemoState | null> => {
    const session = getAuthSession();
    if (!session) {
      setState(EMPTY_LIVE_STATE);
      setSessionError(null);
      setIsInitializing(false);
      await refreshPublicSummary();
      return null;
    }

    setIsSyncing(true);
    setSessionError(null);
    void refreshPublicSummary();
    try {
      const nextState = await pagirvuApiService.fetchWorkspaceState();
      setState(nextState);
      setSessionError(null);
      clearRegistrationDraft();
      return nextState;
    } catch (err) {
      const isAuthRejected =
        (err instanceof ApiHttpError && (err.status === 401 || err.status === 403)) ||
        !getAuthSession();

      if (isAuthRejected) {
        clearAuthSession();
        setState(EMPTY_LIVE_STATE);
        setSessionError(null);
      } else {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : trText(
                'Unable to reach Pagirvu server while restoring your session.',
                'உங்கள் அமர்வை மீட்டெடுக்கும்போது Pagirvu சேவையகத்தைத் தொடர்புகொள்ள முடியவில்லை.',
              );
        setSessionError(msg);
      }
      return null;
    } finally {
      setIsSyncing(false);
      setIsInitializing(false);
    }
  }, [refreshPublicSummary]);

  useEffect(() => {
    let active = true;
    if (!visitorTrackedInPage) {
      visitorTrackedInPage = true;
      void pagirvuApiService.recordVisitorEntry();
    }
    const bootstrap = async () => {
      const hasSession = Boolean(getAuthSession());
      if (!hasSession) {
        setIsInitializing(false);
        await refreshPublicSummary();
        return;
      }
      const firstResult = await refreshWorkspace();
      // If a cold backend wake-up caused a transient error (session still stored), retry once automatically
      if (active && !firstResult && getAuthSession()) {
        setIsInitializing(true);
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        if (active && getAuthSession()) {
          await refreshWorkspace();
        }
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId) ?? null,
    [state.users, state.currentUserId],
  );

  const currentOrganisation = useMemo(
    () =>
      currentUser?.organisationId
        ? state.organisations.find((o) => o.id === currentUser.organisationId) ?? null
        : null,
    [state.organisations, currentUser],
  );

  const runAsyncAction = useCallback(
    async (
      fn: () => Promise<string>,
      options?: { skipSync?: boolean },
    ): Promise<boolean> => {
      try {
        const message = await fn();
        if (!options?.skipSync) {
          await refreshWorkspace();
        } else {
          await refreshPublicSummary();
        }
        addToast({ type: 'success', title: message });
        return true;
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : trText('Unable to complete request.', 'கோரிக்கையை முடிக்க முடியவில்லை.');
        addToast({
          type: 'error',
          title: trText('Action failed', 'செயல் தோல்வியடைந்தது'),
          description: msg,
        });
        return false;
      }
    },
    [refreshWorkspace, refreshPublicSummary, addToast],
  );

  const logoutSession = useCallback(async () => {
    await pagirvuApiService.logout();
    setState(EMPTY_LIVE_STATE);
    setSessionError(null);
    clearRegistrationDraft();
    setIsInitializing(false);
    await refreshPublicSummary();
    addToast({ type: 'info', title: trText('Signed out cleanly', 'வெற்றிகரமாக Logout செய்யப்பட்டது') });
  }, [refreshPublicSummary, addToast]);

  // Fallback compatibility stub should any legacy view invoke synchronous runAction
  const runAction = useCallback(
    (_fn: (s: PagirvuDemoState) => ServiceResult): boolean => {
      addToast({
        type: 'warning',
        title: trText('Action unavailable', 'செயல் கிடைக்கவில்லை'),
        description: trText(
          'This action is not supported here.',
          'இந்தச் செயல் இங்கே ஆதரிக்கப்படவில்லை.',
        ),
      });
      return false;
    },
    [addToast],
  );

  const resetDemoData = useCallback(() => {
    void refreshWorkspace();
    addToast({
      type: 'info',
      title: trText('Workspace synchronized', 'பணியிடம் ஒத்திசைக்கப்பட்டது'),
      description: trText(
        'Reloaded live workspace data.',
        'நேரடி பணியிடத் தரவு மீண்டும் ஏற்றப்பட்டது.',
      ),
    });
  }, [refreshWorkspace, addToast]);

  return (
    <DemoAppContext.Provider
      value={{
        state,
        currentUser,
        currentOrganisation,
        publicSummary,
        isInitializing,
        isSyncing,
        sessionError,
        onboardingInProgress: Boolean(
          !currentUser && registrationDraft && registrationDraft.step > 0,
        ),
        registrationDraft,
        setRegistrationDraft,
        clearRegistrationDraft,
        runAction,
        runAsyncAction,
        refreshWorkspace,
        logoutSession,
        resetDemoData,
      }}
    >
      {children}
    </DemoAppContext.Provider>
  );
};

export const useDemoApp = (): DemoAppContextValue => {
  const ctx = useContext(DemoAppContext);
  if (!ctx) throw new Error('useDemoApp must be used inside DemoAppProvider');
  return ctx;
};
