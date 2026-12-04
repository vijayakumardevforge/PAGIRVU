import React from 'react';
import { RotateCcw, MonitorPlay } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { UserRole } from '../../types';
import { ROLE_LABELS } from '../../utils/format';

const HOME_BY_ROLE: Record<UserRole, string> = {
  MANAGER_OWNER: '/manager',
  ADMIN: '/admin',
  PROVIDER: '/provider',
  NGO: '/ngo',
};

const QUICK_SWITCH_USERS = [
  { userId: 'user-mgr-1', label: 'Manager / Owner (Arjun S.)', role: 'MANAGER_OWNER' as UserRole },
  { userId: 'user-adm-1', label: 'Admin (Kavitha R.)', role: 'ADMIN' as UserRole },
  { userId: 'user-prv-1', label: 'Provider – GreenLeaf (Approved)', role: 'PROVIDER' as UserRole },
  { userId: 'user-prv-3', label: 'Provider – FreshBite (Event)', role: 'PROVIDER' as UserRole },
  { userId: 'user-prv-4', label: 'Provider – Harvest (Pending)', role: 'PROVIDER' as UserRole },
  { userId: 'user-prv-5', label: 'Provider – Metro Events (Rejected)', role: 'PROVIDER' as UserRole },
  { userId: 'user-ngo-1', label: 'NGO – Hope Foundation (Approved)', role: 'NGO' as UserRole },
  { userId: 'user-ngo-2', label: 'NGO – Helping Hands (Approved)', role: 'NGO' as UserRole },
  { userId: 'user-ngo-3', label: 'NGO – Annai Charitable (Receipts)', role: 'NGO' as UserRole },
];

export const DemoModeBar: React.FC = () => {
  const { state, currentUser, runAction, resetDemoData } = useDemoApp();
  const navigate = useNavigate();

  const handleSwitch = (userId: string) => {
    const targetUser = state.users.find((u) => u.id === userId);
    if (!targetUser) return;
    const ok = runAction((s) => pagirvuMockService.loginDemoUser(s, userId));
    if (ok) {
      navigate(HOME_BY_ROLE[targetUser.role]);
    }
  };

  return (
    <div className="border-b border-amber-200 bg-amber-50/95 px-4 py-2 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-200/80 px-2 py-0.5 font-semibold text-amber-950">
            <MonitorPlay className="h-3.5 w-3.5" />
            INTERACTIVE DEMO MODE
          </span>
          <span className="hidden text-amber-900 sm:inline">
            Frontend prototype with simulated React state &amp; fictional data (no live backend or real payments).
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUser && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="demo-role-switcher" className="font-medium text-amber-900">
                Demo Switcher:
              </label>
              <select
                id="demo-role-switcher"
                value={currentUser.id}
                onChange={(e) => handleSwitch(e.target.value)}
                className="rounded-md border border-amber-300 bg-white px-2 py-1 text-xs font-medium text-navy-900 focus:border-forest-700 focus:outline-none"
              >
                {QUICK_SWITCH_USERS.map((item) => (
                  <option key={item.userId} value={item.userId}>
                    {item.label}
                  </option>
                ))}
                {!QUICK_SWITCH_USERS.some((q) => q.userId === currentUser.id) && (
                  <option value={currentUser.id}>
                    {ROLE_LABELS[currentUser.role]} – {currentUser.fullName}
                  </option>
                )}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-950 hover:bg-amber-100 transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
};
