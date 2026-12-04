import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_MOCK_STATE } from '../data/mock/seedData';
import {
  normalizeExpiredFoodState,
  pagirvuMockService,
  ServiceResult,
} from '../services/mock/pagirvuMockService';
import { Organisation, PagirvuDemoState, User } from '../types';
import { useToast } from './ToastContext';

const STORAGE_KEY = 'pagirvu_prototype_state_v1';

interface DemoAppContextValue {
  state: PagirvuDemoState;
  currentUser: User | null;
  currentOrganisation: Organisation | null;
  runAction: (fn: (s: PagirvuDemoState) => ServiceResult) => boolean;
  resetDemoData: () => void;
}

const DemoAppContext = createContext<DemoAppContextValue | undefined>(undefined);

function loadInitialState(): PagirvuDemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PagirvuDemoState>;
      if (
        parsed &&
        Array.isArray(parsed.organisations) &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.foodDonations) &&
        Array.isArray(parsed.goodsDonations) &&
        Array.isArray(parsed.moneyDonations)
      ) {
        return normalizeExpiredFoodState({
          ...INITIAL_MOCK_STATE,
          ...parsed,
        });
      }
    }
  } catch {
    // Fall back to default seed data if storage is unavailable or corrupted
  }
  return normalizeExpiredFoodState(INITIAL_MOCK_STATE);
}

export const DemoAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PagirvuDemoState>(loadInitialState);
  const { addToast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browser modes
    }
  }, [state]);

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

  const runAction = useCallback(
    (fn: (s: PagirvuDemoState) => ServiceResult): boolean => {
      try {
        const result = fn(state);
        setState(normalizeExpiredFoodState(result.nextState));
        addToast({ type: 'success', title: result.message });
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to complete simulated action.';
        addToast({ type: 'error', title: 'Action blocked', description: msg });
        return false;
      }
    },
    [state, addToast],
  );

  const resetDemoData = useCallback(() => {
    setState((prev) =>
      normalizeExpiredFoodState({
        ...INITIAL_MOCK_STATE,
        currentUserId: prev.currentUserId,
      }),
    );
    addToast({
      type: 'info',
      title: 'Demo data restored',
      description: 'All fictional records were reset to the initial presentation baseline.',
    });
  }, [addToast]);

  return (
    <DemoAppContext.Provider
      value={{ state, currentUser, currentOrganisation, runAction, resetDemoData }}
    >
      {children}
    </DemoAppContext.Provider>
  );
};

export function useDemoApp() {
  const ctx = useContext(DemoAppContext);
  if (!ctx) {
    throw new Error('useDemoApp must be used within DemoAppProvider');
  }
  return ctx;
}
