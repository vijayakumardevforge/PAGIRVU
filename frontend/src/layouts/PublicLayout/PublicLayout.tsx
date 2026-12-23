import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { LanguageToggleButton } from '../../components/common/LanguageToggleButton';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types';

const ROLE_HOME: Record<UserRole, string> = {
  MANAGER_OWNER: '/manager',
  ADMIN: '/admin',
  PROVIDER: '/provider',
  NGO: '/ngo',
};

const NAV_LINKS = [
  { to: '/', label: 'Home', labelTa: 'முகப்பு' },
  { to: '/about', label: 'About', labelTa: 'எங்களைப் பற்றி' },
  { to: '/how-it-works', label: 'How It Works', labelTa: 'செயல்முறை' },
  { to: '/help', label: 'Help / FAQ', labelTa: 'உதவி / FAQ' },
  { to: '/contact', label: 'Contact', labelTa: 'தொடர்பு' },
];

export const PublicLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser, onboardingInProgress } = useDemoApp();
  const { tr } = useLanguage();
  const location = useLocation();
  const isOnRegisterRoute = location.pathname === '/register';
  const resumeRegistrationActive = !currentUser && onboardingInProgress;
  const hideHeaderAuthActions = resumeRegistrationActive && isOnRegisterRoute;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F6] text-[#182329]">
      <header className="sticky top-0 z-40 border-b border-[#E5E9E6] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-forest-900'
                      : 'text-[#64716D] hover:text-navy-900'
                  }`
                }
              >
                {tr(link.label, link.labelTa)}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <LanguageToggleButton />
            {currentUser ? (
              <Link
                to={ROLE_HOME[currentUser.role]}
                className="rounded-lg bg-[#126B43] px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] hover:bg-[#0E5837] transition-colors"
              >
                {tr('Open Dashboard', 'Dashboard திறக்க')}
              </Link>
            ) : hideHeaderAuthActions ? null : resumeRegistrationActive ? (
              <Link
                to="/register"
                className="rounded-lg bg-[#126B43] px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] hover:bg-[#0E5837] transition-colors"
              >
                {tr('Continue Registration', 'பதிவைத் தொடரவும்')}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-sm font-medium text-navy-900 hover:bg-[#F7F8F6] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-[#126B43] px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(24,35,41,0.04)] hover:bg-[#0E5837] transition-colors"
                >
                  {tr('Register Organisation', 'நிறுவனம் பதிவு செய்க')}
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <LanguageToggleButton compact />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="rounded-lg p-2 text-[#64716D] hover:bg-[#F1F5F3] active:scale-95 transition-all duration-150"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div
          aria-hidden={!mobileOpen}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
            mobileOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-[#E5E9E6] bg-white px-4 py-4">
              <div className="flex flex-col gap-3">
                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `rounded-lg px-3 py-2 text-sm font-medium transition-colors active:scale-[0.98] ${
                        isActive
                          ? 'bg-forest-50 text-forest-900'
                          : 'text-[#46524E] hover:bg-[#F7F8F6]'
                      }`
                    }
                  >
                    {tr(link.label, link.labelTa)}
                  </NavLink>
                ))}
                {(currentUser || !hideHeaderAuthActions) && (
                  <div className="mt-2 flex flex-col gap-2 border-t border-[#F1F5F3] pt-3">
                    {currentUser ? (
                      <Link
                        to={ROLE_HOME[currentUser.role]}
                        tabIndex={mobileOpen ? 0 : -1}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg bg-[#126B43] px-4 py-2.5 text-center text-sm font-medium text-white active:scale-[0.99] transition-transform"
                      >
                        {tr('Open Dashboard', 'Dashboard திறக்க')}
                      </Link>
                    ) : resumeRegistrationActive ? (
                      <Link
                        to="/register"
                        tabIndex={mobileOpen ? 0 : -1}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg bg-[#126B43] px-4 py-2.5 text-center text-sm font-medium text-white active:scale-[0.99] transition-transform"
                      >
                        {tr('Continue Registration', 'பதிவைத் தொடரவும்')}
                      </Link>
                    ) : (
                      <>
                        <Link
                          to="/login"
                          tabIndex={mobileOpen ? 0 : -1}
                          onClick={() => setMobileOpen(false)}
                          className="rounded-lg border border-[#D8DFDA] px-4 py-2 text-center text-sm font-medium text-navy-900 active:scale-[0.99] transition-transform"
                        >
                          Login
                        </Link>
                        <Link
                          to="/register"
                          tabIndex={mobileOpen ? 0 : -1}
                          onClick={() => setMobileOpen(false)}
                          className="rounded-lg bg-[#126B43] px-4 py-2 text-center text-sm font-medium text-white active:scale-[0.99] transition-transform"
                        >
                          {tr('Register Organisation', 'நிறுவனம் பதிவு செய்க')}
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#174E43] bg-[#073B35] text-[#D8E5DF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo dark />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#7E8985]">
                {tr(
                  'Pagirvu – Food and Essential Resource Donation Management Platform. Connecting approved providers with verified charitable trusts and NGOs through transparent coordination, direct handovers, and auditable confirmation records.',
                  'Pagirvu – உணவு மற்றும் அத்தியாவசியப் பொருட்கள் நன்கொடை மேலாண்மை தளம். அனுமதிக்கப்பட்ட Providers / Donors மற்றும் சரிபார்க்கப்பட்ட Trust / NGOs இடையே நேரடி ஒப்படைப்பு மற்றும் வெளிப்படையான பதிவுகளுடன் இணைக்கிறது.',
                )}
              </p>
              <p className="mt-3 text-xs text-[#9EE0A8]">
                {tr(
                  'Direct Organisation-to-NGO Coordination: Providers deliver directly to verified trusts; optional monetary transfers happen strictly outside Pagirvu.',
                  'நேரடி Provider–NGO ஒருங்கிணைப்பு: Providers நேரடியாக Verified Trusts-க்கு வழங்குவார்கள்; பணப் பரிமாற்றங்கள் Pagirvu-க்கு வெளியே மட்டுமே நடைபெறும்.',
                )}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
                {tr('Platform', 'தளம்')}
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/about" className="hover:text-white">
                    {tr('About Pagirvu', 'Pagirvu பற்றி')}
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-white">
                    {tr('How It Works', 'எப்படி செயல்படுகிறது')}
                  </Link>
                </li>
                <li>
                  <Link to="/help" className="hover:text-white">
                    {tr('Help & FAQ', 'உதவி & FAQ')}
                  </Link>
                </li>
                <li>
                  <Link to="/policy" className="hover:text-white">
                    {tr('Safety & Policy', 'பாதுகாப்பு & கொள்கை')}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
                {tr('Organisation Access', 'நிறுவன அணுகல்')}
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                {!resumeRegistrationActive && (
                  <li>
                    <Link to="/login" className="hover:text-white">
                      {tr('Portal Login', 'Portal Login')}
                    </Link>
                  </li>
                )}
                <li>
                  <Link to="/register" className="hover:text-white">
                    {resumeRegistrationActive
                      ? tr('Continue Registration', 'பதிவைத் தொடரவும்')
                      : tr('Register Provider / NGO', 'Provider / NGO பதிவு செய்க')}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white">
                    {tr('Contact Support', 'தொடர்பு கொள்ள')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#174E43] pt-6 text-xs text-[#7E8985] sm:flex-row">
            <span>
              {tr(
                '© 2026 Pagirvu – Food and Essential Resource Donation Management Platform',
                '© 2026 Pagirvu – உணவு மற்றும் அத்தியாவசியப் பொருள் நன்கொடை தளம்',
              )}
            </span>
            <span>
              {tr(
                'Tamil Nadu Organisation-to-NGO Coordination Platform',
                'தமிழ்நாடு Provider–NGO நேரடி ஒருங்கிணைப்பு தளம்',
              )}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
