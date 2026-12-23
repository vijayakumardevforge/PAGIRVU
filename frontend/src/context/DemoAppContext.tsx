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
import { Organisation, PagirvuDemoState, User } from '../types';
import { syncServerTime } from '../utils/serverTime';
import { trText } from './LanguageContext';
import { useToast } from './ToastContext';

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
  setOnboardingInProgress: (active: boolean) => void;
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
  const [onboardingInProgress, setOnboardingInProgress] = useState<boolean>(false);
  const { addToast } = useToast();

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
        onboardingInProgress,
        setOnboardingInProgress,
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
