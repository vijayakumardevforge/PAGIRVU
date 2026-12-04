import React from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw, Sparkles } from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { UserRole } from '../../types';

export const QUICK_SWITCH_USERS = [
  { userId: 'user-mgr-1', label: 'Manager / Owner — Arjun Sundaram' },
  { userId: 'user-adm-1', label: 'Admin — Kavitha Raman' },
  { userId: 'user-prv-1', label: 'Provider (Approved) — GreenLeaf Services' },
  { userId: 'user-prv-2', label: 'Provider (Approved) — Sunrise Tech' },
  { userId: 'user-prv-3', label: 'Provider (Events) — FreshBite Catering' },
  { userId: 'user-prv-4', label: 'Provider (Pending Review) — Harvest Kitchens' },
  { userId: 'user-prv-5', label: 'Provider (Rejected) — Metro Events' },
  { userId: 'user-prv-6', label: 'Provider (Draft Docs) — BlueWave Foods' },
  { userId: 'user-ngo-1', label: 'NGO (Approved) — Hope Foundation' },
  { userId: 'user-ngo-2', label: 'NGO (Approved) — Helping Hands' },
  { userId: 'user-ngo-4', label: 'NGO (Pending) — Vidya Jyothi Trust' },
];

function homeRouteForRole(role: UserRole): string {
  switch (role) {
    case 'MANAGER_OWNER':
      return '/manager';
    case 'ADMIN':
      return '/admin';
    case 'PROVIDER':
      return '/provider';
    case 'NGO':
      return '/ngo';
  }
}

export const DemoModeBar: React.FC = () => {
  const { state, currentUser, runAction, resetDemoData } = useDemoApp();
  const navigate = useNavigate();

  const handleQuickSwitch = (userId: string) => {
    if (!userId || userId === currentUser?.id) return;
    const targetUser = state.users.find((u) => u.id === userId);
    const ok = runAction((s) => pagirvuMockService.loginDemoUser(s, userId));
    if (ok && targetUser) {
      navigate(homeRouteForRole(targetUser.role));
    }
  };

  return (
    <div className="border-b border-[#E5E9E6] bg-[#F1F4F1] px-4 py-1.5 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 text-[#5B6763]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0D2] px-2 py-0.5 text-[11px] font-semibold text-[#94600A] border border-[#F6DFB0]">
            <Sparkles className="h-3 w-3" />
            Demo Prototype
          </span>
          <span className="hidden sm:inline">
            Simulated browser state persisted locally · No external backend or real payment processing
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="demo-role-switcher" className="text-[11px] font-medium text-[#64716D]">
            Demo Switcher:
          </label>
          <select
            id="demo-role-switcher"
            aria-label="Demo Switcher"
            value={currentUser?.id ?? ''}
            onChange={(e) => handleQuickSwitch(e.target.value)}
            className="max-w-[230px] rounded-md border border-[#D4DCD7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#182329] focus:border-[#126B43] focus:outline-none"
          >
            {QUICK_SWITCH_USERS.filter((q) => state.users.some((u) => u.id === q.userId)).map(
              (item) => (
                <option key={item.userId} value={item.userId}>
                  {item.label}
                </option>
              ),
            )}
            {currentUser && !QUICK_SWITCH_USERS.some((q) => q.userId === currentUser.id) && (
              <option value={currentUser.id}>
                Current: {currentUser.fullName} ({currentUser.role})
              </option>
            )}
          </select>

          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D4DCD7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#182329] hover:bg-[#F7F8F6] transition-colors"
          >
            <RotateCcw className="h-3 w-3 text-[#64716D]" />
            Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
};
