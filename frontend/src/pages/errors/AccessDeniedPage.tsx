import React from 'react';
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { LanguageToggleButton } from '../../components/common/LanguageToggleButton';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types';
import { getRoleLabel } from '../../utils/format';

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
  const { currentUser, logoutSession } = useDemoApp();
  const { tr, language } = useLanguage();
  const navigate = useNavigate();

  const homePath = currentUser ? HOME_BY_ROLE[currentUser.role] : '/login';

  const handleLogout = async () => {
    await logoutSession();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F6] text-[#182329]">
      <header className="border-b border-[#E5E9E6] bg-white px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          <BrandLogo to={homePath} />
          <div className="flex items-center gap-2">
            <LanguageToggleButton compact />
            {currentUser && (
              <span className="hidden sm:inline rounded-full border border-[#E5E9E6] bg-[#F7F8F6] px-3 py-1 text-[12px] font-medium text-[#182329]">
                {tr('Signed in as', 'தற்போதைய கணக்கு:')} {getRoleLabel(currentUser.role, language)}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-xl border border-[#F4C8C4] bg-white p-7 text-center shadow-[0_1px_3px_rgba(24,35,41,0.06)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FCE5E3] text-[#B83D35]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-[#B83D35]">
            {tr('403 • Access Denied', '403 • அணுகல் மறுக்கப்பட்டது')}
          </p>
          <h1 className="mt-1 text-[24px] font-bold text-[#182329]">
            {tr('Unauthorised Page Access', 'அனுமதியற்ற பக்க அணுகல்')}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#64716D]">
            {tr('The route', 'இந்தப் பக்கம்')}{' '}
            <span className="font-mono text-[12px] text-[#182329]">{attemptedPath}</span>{' '}
            {tr('is restricted to', 'அணுகல்')}{' '}
            <strong>{getRoleLabel(requiredRole, language)}</strong>{' '}
            {tr('accounts only.', 'கணக்குகளுக்கு மட்டுமே அனுமதிக்கப்பட்டுள்ளது.')}
            {currentUser && (
              <>
                {' '}
                {tr('Your active session is signed in as', 'நீங்கள் தற்போது')}{' '}
                <strong>{getRoleLabel(currentUser.role, language)}</strong>{' '}
                {tr('and cannot view this area.', 'கணக்கில் உள்ளதால் இந்தப் பகுதியைப் பார்க்க முடியாது.')}
              </>
            )}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to={homePath} className="pg-btn-primary">
              <ArrowLeft className="h-4 w-4" />
              {currentUser
                ? tr(
                    `Go to ${getRoleLabel(currentUser.role, language)} Dashboard`,
                    `${getRoleLabel(currentUser.role, language)} Dashboard-க்குச் செல்லவும்`,
                  )
                : tr('Go to Login', 'Login பக்கத்திற்குச் செல்லவும்')}
            </Link>
            {currentUser && (
              <button type="button" onClick={handleLogout} className="pg-btn-secondary">
                <LogOut className="h-4 w-4" />
                {tr('Sign Out', 'வெளியேறு (Logout)')}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
