import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { DemoModeBar } from '../../components/common/DemoModeBar';
import { useDemoApp } from '../../context/DemoAppContext';
import { UserRole } from '../../types';

const ROLE_HOME: Record<UserRole, string> = {
  MANAGER_OWNER: '/manager',
  ADMIN: '/admin',
  PROVIDER: '/provider',
  NGO: '/ngo',
};

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/help', label: 'Help / FAQ' },
  { to: '/contact', label: 'Contact' },
];

export const PublicLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser } = useDemoApp();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <DemoModeBar />
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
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
                      : 'text-slate-600 hover:text-navy-900'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {currentUser ? (
              <Link
                to={ROLE_HOME[currentUser.role]}
                className="rounded-lg bg-forest-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-forest-800 transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-forest-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-forest-800 transition-colors"
                >
                  Register Organisation
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-forest-50 text-forest-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
                {currentUser ? (
                  <Link
                    to={ROLE_HOME[currentUser.role]}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-forest-900 px-4 py-2.5 text-center text-sm font-medium text-white"
                  >
                    Open Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-medium text-navy-900"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg bg-forest-900 px-4 py-2 text-center text-sm font-medium text-white"
                    >
                      Register Organisation
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo dark />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                Pagirvu – Food and Essential Resource Donation Management Platform. Connecting
                approved providers with verified charitable trusts and NGOs through transparent
                coordination, direct handovers, and auditable confirmation records.
              </p>
              <p className="mt-3 text-xs text-amber-300">
                Interactive Prototype Notice: All organisations, donation listings, and amounts shown
                are fictional demo data. Pagirvu does not manage transport or process money transfers.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
                Platform
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/about" className="hover:text-white">
                    About Pagirvu
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-white">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/help" className="hover:text-white">
                    Help &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/policy" className="hover:text-white">
                    Safety &amp; Policy
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
                Organisation Access
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/login" className="hover:text-white">
                    Demo &amp; Portal Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-white">
                    Register Provider / NGO
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white">
                    Contact Support
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
            <span>© 2026 Pagirvu – Food and Essential Resource Donation Management Platform</span>
            <span>Interactive College Project Prototype • Version 1.1 Baseline</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
