import React, { useState } from 'react';
import { Eye, EyeOff, Lock, MonitorPlay, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { UserRole } from '../../types';
import { ROLE_LABELS } from '../../utils/format';

const ROLE_HOME: Record<UserRole, string> = {
  MANAGER_OWNER: '/manager',
  ADMIN: '/admin',
  PROVIDER: '/provider',
  NGO: '/ngo',
};

const DEMO_ACCOUNTS = [
  {
    userId: 'user-mgr-1',
    title: 'Manager / Owner',
    subtitle: 'Arjun Sundaram • Platform Oversight & Admin Accounts',
    email: 'manager@pagirvu.demo',
    badge: 'APPROVED',
    note: 'No private document access',
  },
  {
    userId: 'user-adm-1',
    title: 'Admin',
    subtitle: 'Kavitha Raman • Verification & Account Moderation',
    email: 'admin@pagirvu.demo',
    badge: 'ACTIVE',
    note: 'Can review pending orgs & docs',
  },
  {
    userId: 'user-prv-1',
    title: 'Donor / Provider (Approved)',
    subtitle: 'GreenLeaf Corporate Services • Food & Goods',
    email: 'provider@greenleaf.demo',
    badge: 'APPROVED',
    note: 'Full Phase 2–4 workflows enabled',
  },
  {
    userId: 'user-ngo-1',
    title: 'Trust / NGO (Approved)',
    subtitle: 'Hope Foundation Trust • Requirements & Distribution',
    email: 'ngo@hopefoundation.demo',
    badge: 'APPROVED',
    note: 'Includes Phase 5 Distribution',
  },
  {
    userId: 'user-ngo-2',
    title: 'Trust / NGO (Revision & Money)',
    subtitle: 'Helping Hands NGO • Revised Proposals & Reported Money',
    email: 'contact@helpinghands.demo',
    badge: 'APPROVED',
    note: 'Demonstrates revision acceptance',
  },
  {
    userId: 'user-ngo-3',
    title: 'Trust / NGO (Pending Receipts)',
    subtitle: 'Annai Charitable Trust • Confirm Handover Receipts',
    email: 'trust@annaicharitable.demo',
    badge: 'APPROVED',
    note: 'Has HANDED_OVER food & goods batches',
  },
  {
    userId: 'user-prv-5',
    title: 'Provider (Rejected Demo)',
    subtitle: 'Metro Events & Catering • Correction & Resubmit Flow',
    email: 'rejected@metroevents.demo',
    badge: 'REJECTED',
    note: 'Demonstrates Phase 1 rejection loop',
  },
  {
    userId: 'user-prv-4',
    title: 'Provider (Pending Demo)',
    subtitle: 'Harvest Kitchens Pvt Ltd • Awaiting Admin Review',
    email: 'pending@harvestkitchens.demo',
    badge: 'PENDING',
    note: 'Donation actions gated until approved',
  },
];

export const LoginPage: React.FC = () => {
  const { state, runAction } = useDemoApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('provider@greenleaf.demo');
  const [password, setPassword] = useState('Demo@1234');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !password.trim()) {
      setFormError('Email and password are required.');
      return;
    }
    const user = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!user) {
      setFormError('Demo account not found. Pick one of the Demo Access buttons on the right.');
      return;
    }
    const ok = runAction((s) => pagirvuMockService.loginByEmail(s, email));
    if (ok) navigate(ROLE_HOME[user.role]);
  };

  const handleQuickDemo = (userId: string) => {
    const user = state.users.find((u) => u.id === userId);
    if (!user) return;
    const ok = runAction((s) => pagirvuMockService.loginDemoUser(s, userId));
    if (ok) navigate(ROLE_HOME[user.role]);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Standard Login Form */}
        <div className="lg:col-span-5">
          <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800">
              <Lock className="h-3.5 w-3.5" />
              Pagirvu Portal Login
            </div>
            <h1 className="mt-2 text-2xl font-bold text-navy-900">Sign In to Pagirvu</h1>
            <p className="mt-1 text-xs text-[#64716D]">
              Demo prototype sign-in. In production, Spring Security cookie sessions + CSRF protect all endpoints.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#46524E]">
                  Login Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3.5 py-2.5 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="user@organisation.demo"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#46524E]"
                >
                  Password (Simulated Demo)
                </label>
                <div className="relative mt-1">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#D8DFDA] px-3.5 py-2.5 pr-10 text-sm focus:border-forest-700 focus:outline-none"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-[#7E8985] hover:text-[#64716D]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] transition-colors"
              >
                Sign In
              </button>
            </form>

            <div className="mt-5 border-t border-[#E5E9E6] pt-4 text-xs text-[#64716D]">
              New Provider or Trust / NGO?{' '}
              <Link to="/register" className="font-semibold text-forest-800 hover:underline">
                Register an organisation
              </Link>
              <p className="mt-2 text-[11px] text-[#7E8985]">
                Public registration never permits Manager or Admin roles. Forgotten-password recovery
                is deferred until email verification is configured.
              </p>
            </div>
          </div>
        </div>

        {/* Demo Access Section */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-amber-200 bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MonitorPlay className="h-5 w-5 text-amber-600" />
                <h2 className="text-lg font-bold text-navy-900">
                  Demo Access (Presentation Quick-Login)
                </h2>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                Frontend Prototype Only
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#64716D]">
              Click any persona card below to enter its role-specific dashboard immediately and
              demonstrate Pagirvu workflows to your project guide.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.userId}
                  type="button"
                  onClick={() => handleQuickDemo(acct.userId)}
                  className="flex flex-col justify-between rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-4 text-left hover:border-forest-700 hover:bg-forest-50/40 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-navy-900">{acct.title}</span>
                      <StatusBadge status={acct.badge} />
                    </div>
                    <p className="mt-1 text-xs text-[#64716D]">{acct.subtitle}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E5E9E6]/80 pt-2 text-[11px]">
                    <span className="font-mono text-[#64716D]">{acct.email}</span>
                    <span className="font-semibold text-forest-800">Enter →</span>
                  </div>
                </button>
              ))}
            </div>

            {state.users.some((u) => u.id.startsWith('user-') && !DEMO_ACCOUNTS.some((d) => d.userId === u.id) && (u.role === 'PROVIDER' || u.role === 'NGO')) && (
              <div className="mt-5 border-t border-[#E5E9E6] pt-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                  <ShieldCheck className="h-4 w-4 text-forest-700" />
                  Newly Registered / Additional Demo Organisations
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {state.users
                    .filter(
                      (u) =>
                        (u.role === 'PROVIDER' || u.role === 'NGO') &&
                        !DEMO_ACCOUNTS.some((d) => d.userId === u.id),
                    )
                    .map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleQuickDemo(u.id)}
                        className="rounded-lg border border-[#E5E9E6] bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:border-forest-700"
                      >
                        {ROLE_LABELS[u.role]}: {u.fullName}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
