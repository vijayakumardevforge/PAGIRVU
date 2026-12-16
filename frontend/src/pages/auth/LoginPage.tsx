import React, { useEffect, useState } from 'react';
import { Building2, Eye, EyeOff, Lock, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { UserRole } from '../../types';

const ROLE_HOME: Record<UserRole, string> = {
  MANAGER_OWNER: '/manager',
  ADMIN: '/admin',
  PROVIDER: '/provider',
  NGO: '/ngo',
};

function resolvePostLoginPath(role: UserRole, from?: string): string {
  const home = ROLE_HOME[role] ?? '/';
  if (from && (from === home || from.startsWith(`${home}/`))) {
    return from;
  }
  return home;
}

export const LoginPage: React.FC = () => {
  const { currentUser, isInitializing, runAsyncAction, refreshWorkspace } = useDemoApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isInitializing && currentUser) {
      navigate(resolvePostLoginPath(currentUser.role, fromPath), { replace: true });
    }
  }, [isInitializing, currentUser, fromPath, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !password.trim()) {
      setFormError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    let loggedInRole: UserRole = 'PROVIDER';
    const ok = await runAsyncAction(
      async () => {
        const res = await pagirvuApiService.login(email.trim(), password);
        loggedInRole = res.user.role as UserRole;
        return `Welcome back, ${res.user.fullName}`;
      },
      { skipSync: true },
    );
    if (ok) {
      await refreshWorkspace();
      navigate(resolvePostLoginPath(loggedInRole, fromPath), { replace: true });
    } else {
      setFormError('Invalid email or password, or account is suspended.');
    }
    setSubmitting(false);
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
              Sign in with your registered Pagirvu account.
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
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3.5 py-2.5 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="you@organisation.in"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#46524E]"
                >
                  Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#D8DFDA] px-3.5 py-2.5 pr-10 text-sm focus:border-forest-700 focus:outline-none"
                    placeholder="Enter your password"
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
                disabled={submitting}
                className="w-full rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-5 border-t border-[#E5E9E6] pt-4 text-xs text-[#64716D]">
              New Donor / Provider or Trust / NGO?{' '}
              <Link to="/register" className="font-semibold text-forest-800 hover:underline">
                Register an account
              </Link>
              <p className="mt-2 text-[11px] text-[#7E8985]">
                Public registration creates Provider or NGO accounts with initial Pending status.
                Administrator accounts are provisioned securely on the server.
              </p>
            </div>
          </div>
        </div>

        {/* Account Roles Overview */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#126B43]" />
                <h2 className="text-lg font-bold text-navy-900">
                  Pagirvu Verified Coordination Portals
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <Building2 className="h-4 w-4 text-[#126B43]" />
                  Donor / Food &amp; Goods Provider
                </div>
                <p className="text-xs text-[#64716D] leading-relaxed">
                  Corporate kitchens, recurring caterers, goods donors, and individual event
                  organisers publish food servings or essential goods and manage direct pickups.
                </p>
                <Link
                  to="/register?type=PROVIDER"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#126B43] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Register Provider →
                </Link>
              </div>

              <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <Users className="h-4 w-4 text-[#126B43]" />
                  Charitable Trust / NGO
                </div>
                <p className="text-xs text-[#64716D] leading-relaxed">
                  Registered NGOs discover district-prioritised food and goods donations, confirm
                  handovers, log community distributions, and manage official UPI/bank instructions.
                </p>
                <Link
                  to="/register?type=NGO"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#126B43] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Register Trust / NGO →
                </Link>
              </div>
            </div>

            <div className="rounded-lg border border-[#E5E9E6] bg-[#FAFDF9] p-4 text-xs text-[#46524E] space-y-1">
              <p className="font-semibold text-navy-900">Genuine Document Verification Workflow</p>
              <p>
                All newly registered providers and NGOs begin in <strong>Pending</strong> status.
                Authorised Administrators review private verification documents before approving
                accounts for full coordination access.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
