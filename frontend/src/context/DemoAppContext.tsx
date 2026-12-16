import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthSession,
  getAuthSession,
} from '../services/api/apiClient';
import { EMPTY_LIVE_STATE } from '../services/api/apiMappers';
import {
  pagirvuApiService,
  PublicSummaryDto,
} from '../services/api/pagirvuApiService';
import { Organisation, PagirvuDemoState, User } from '../types';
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
  isSyncing: boolean;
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

export const DemoAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PagirvuDemoState>(EMPTY_LIVE_STATE);
  const [publicSummary, setPublicSummary] = useState<PublicSummaryDto>(DEFAULT_SUMMARY);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const { addToast } = useToast();

  const refreshPublicSummary = useCallback(async () => {
    try {
      const summary = await pagirvuApiService.fetchPublicSummary();
      setPublicSummary(summary);
    } catch {
      // Keep default zeros if backend is starting up
    }
  }, []);

  const refreshWorkspace = useCallback(async (): Promise<PagirvuDemoState | null> => {
    const session = getAuthSession();
    if (!session) {
      setState(EMPTY_LIVE_STATE);
      await refreshPublicSummary();
      return null;
    }

    setIsSyncing(true);
    try {
      const nextState = await pagirvuApiService.fetchWorkspaceState();
      setState(nextState);
      await refreshPublicSummary();
      return nextState;
    } catch {
      clearAuthSession();
      setState(EMPTY_LIVE_STATE);
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [refreshPublicSummary]);

  useEffect(() => {
    void refreshWorkspace();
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
        const msg = err instanceof Error ? err.message : 'Unable to complete request.';
        addToast({ type: 'error', title: 'Action failed', description: msg });
        return false;
      }
    },
    [refreshWorkspace, refreshPublicSummary, addToast],
  );

  const logoutSession = useCallback(async () => {
    await pagirvuApiService.logout();
    setState(EMPTY_LIVE_STATE);
    await refreshPublicSummary();
    addToast({ type: 'info', title: 'Signed out cleanly' });
  }, [refreshPublicSummary, addToast]);

  // Fallback compatibility stub should any legacy view invoke synchronous runAction
  const runAction = useCallback(
    (_fn: (s: PagirvuDemoState) => ServiceResult): boolean => {
      addToast({
        type: 'warning',
        title: 'Live backend mode active',
        description: 'This action requires backend endpoint integration.',
      });
      return false;
    },
    [addToast],
  );

  const resetDemoData = useCallback(() => {
    void refreshWorkspace();
    addToast({
      type: 'info',
      title: 'Workspace synchronized',
      description: 'Reloaded live data directly from PostgreSQL.',
    });
  }, [refreshWorkspace, addToast]);

  return (
    <DemoAppContext.Provider
      value={{
        state,
        currentUser,
        currentOrganisation,
        publicSummary,
        isSyncing,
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

export function useDemoApp() {
  const ctx = useContext(DemoAppContext);
  if (!ctx) {
    throw new Error('useDemoApp must be used inside DemoAppProvider');
  }
  return ctx;
}
