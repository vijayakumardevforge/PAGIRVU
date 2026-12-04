import React from 'react';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { DemoModeBar } from '../../components/common/DemoModeBar';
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

interface AccessDeniedPageProps {
  requiredRole: UserRole;
  attemptedPath: string;
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({
  requiredRole,
  attemptedPath,
}) => {
  const { currentUser, runAction } = useDemoApp();
  const navigate = useNavigate();

  const homePath = currentUser ? HOME_BY_ROLE[currentUser.role] : '/login';

  const handleLogout = () => {
    const ok = runAction((s) => pagirvuMockService.logout(s));
    if (ok) navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F6] text-[#182329]">
      <DemoModeBar />
      <header className="border-b border-[#E5E9E6] bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <BrandLogo to={homePath} />
          {currentUser && (
            <span className="rounded-full border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-1 text-[12px] font-medium text-[#182329]">
              Signed in as {ROLE_LABELS[currentUser.role]}
            </span>
          )}
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-xl border border-[#F4C8C4] bg-white p-7 text-center shadow-[0_1px_3px_rgba(24,35,41,0.06)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FCE5E3] text-[#B83D35]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-[#B83D35]">
            403 • Access Denied
          </p>
          <h1 className="mt-1 text-[24px] font-bold text-[#182329]">Unauthorised Page Access</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#64716D]">
            The route <span className="font-mono text-[12px] text-[#182329]">{attemptedPath}</span>{' '}
            is restricted to <strong>{ROLE_LABELS[requiredRole]}</strong> accounts only.
            {currentUser && (
              <>
                {' '}
                Your active session is signed in as{' '}
                <strong>{ROLE_LABELS[currentUser.role]}</strong> and cannot view this area.
              </>
            )}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to={homePath} className="pg-btn-primary">
              <ArrowLeft className="h-4 w-4" />
              Go to {currentUser ? ROLE_LABELS[currentUser.role] : 'Login'} Dashboard
            </Link>
            {currentUser && (
              <button type="button" onClick={handleLogout} className="pg-btn-secondary">
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
