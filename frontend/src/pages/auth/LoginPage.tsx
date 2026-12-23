import React, { useEffect, useState } from 'react';
import { Building2, Eye, EyeOff, Lock, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { GoogleAuthResult, pagirvuApiService } from '../../services/api/pagirvuApiService';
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
  const { tr } = useLanguage();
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
      setFormError(tr('Email and password are required.', 'Email மற்றும் Password அவசியம்.'));
      return;
    }

    setSubmitting(true);
    let loggedInRole: UserRole = 'PROVIDER';
    const ok = await runAsyncAction(
      async () => {
        try {
          const res = await pagirvuApiService.login(email.trim(), password);
          loggedInRole = res.user.role as UserRole;
          return tr(`Welcome back, ${res.user.fullName}`, `நல்வரவு, ${res.user.fullName}`);
        } catch (err) {
          setFormError(
            err instanceof Error && err.message
              ? err.message
              : tr(
                  'Invalid email or password, or account is suspended.',
                  'Email அல்லது Password தவறு, அல்லது கணக்கு நிறுத்தப்பட்டுள்ளது.',
                ),
          );
          throw err;
        }
      },
      { skipSync: true },
    );
    if (ok) {
      await refreshWorkspace();
      navigate(resolvePostLoginPath(loggedInRole, fromPath), { replace: true });
    }
    setSubmitting(false);
  };

  const handleGoogleCredential = async (idToken: string) => {
    setFormError('');
    setSubmitting(true);
    let destination: string | null = null;
    let googlePrefill: { email: string; fullName: string; idToken: string } | null = null;

    const ok = await runAsyncAction(
      async () => {
        try {
          const res: GoogleAuthResult = await pagirvuApiService.loginWithGoogle(idToken);
          if (res.authenticated && res.auth) {
            destination = resolvePostLoginPath(res.auth.user.role as UserRole, fromPath);
            return tr(`Welcome back, ${res.auth.user.fullName}`, `நல்வரவு, ${res.auth.user.fullName}`);
          }
          if (res.googlePrefill) {
            googlePrefill = {
              email: res.googlePrefill.email,
              fullName: res.googlePrefill.fullName,
              idToken,
            };
          }
          return tr(
            'Google account verified! Complete organisation registration to finish creating your account.',
            'Google கணக்கு சரிபார்க்கப்பட்டது! உங்கள் கணக்கை முடிக்க பதிவு விவரங்களை பூர்த்தி செய்யவும்.',
          );
        } catch (err) {
          setFormError(
            err instanceof Error && err.message
              ? err.message
              : tr(
                  'Google Sign-In failed. Please try again or use Email & Password.',
                  'Google Sign-In தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும் அல்லது Email & Password பயன்படுத்தவும்.',
                ),
          );
          throw err;
        }
      },
      { skipSync: true },
    );

    if (ok && destination) {
      await refreshWorkspace();
      navigate(destination, { replace: true });
    } else if (ok && googlePrefill) {
      navigate('/register', { state: { googlePrefill } });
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
            <h1 className="mt-2 text-2xl font-bold text-navy-900">
              {tr('Sign In to Pagirvu', 'Pagirvu-க்குள் Login செய்க')}
            </h1>
            <p className="mt-1 text-xs text-[#64716D]">
              {tr(
                'Sign in with your registered Pagirvu account.',
                'பதிவு செய்த Pagirvu கணக்கு மூலம் உள்நுழையவும்.',
              )}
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
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-[#46524E]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#126B43] hover:underline"
                  >
                    {tr('Forgot password?', 'Password மறந்துவிட்டதா?')}
                  </Link>
                </div>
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
                    placeholder={tr('Enter your password', 'உங்கள் Password-ஐ உள்ளிடவும்')}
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
                {submitting ? tr('Signing In...', 'Login ஆகிறது...') : tr('Sign In', 'Login செய்க')}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5E9E6]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64716D]">
                {tr('or', 'அல்லது')}
              </span>
              <div className="h-px flex-1 bg-[#E5E9E6]" />
            </div>

            <GoogleSignInButton
              mode="signin"
              disabled={submitting}
              onCredential={handleGoogleCredential}
              onError={(msg) => setFormError(msg)}
            />

            <div className="mt-5 border-t border-[#E5E9E6] pt-4 text-xs text-[#64716D]">
              {tr('New Donor / Provider or Trust / NGO?', 'புதிய Donor / Provider அல்லது Trust / NGO?')}{' '}
              <Link to="/register" className="font-semibold text-forest-800 hover:underline">
                {tr('Register an account', 'புதிய கணக்குப் பதிவு')}
              </Link>
              <p className="mt-2 text-[11px] text-[#7E8985]">
                {tr(
                  'Public registration creates Provider or NGO accounts with initial Pending status. Administrator accounts are provisioned securely on the server.',
                  'பொதுப் பதிவு மூலம் Provider அல்லது NGO கணக்குகள் Pending நிலையில் தொடங்கும். Admin கணக்குகள் பாதுகாப்பாக அமைக்கப்படுகின்றன.',
                )}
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
                  {tr('Pagirvu Verified Coordination Portals', 'Pagirvu சரிபார்க்கப்பட்ட தளம்')}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <Building2 className="h-4 w-4 text-[#126B43]" />
                  {tr('Donor / Food & Goods Provider', 'Donor / உணவு & பொருள் Provider')}
                </div>
                <p className="text-xs text-[#64716D] leading-relaxed">
                  {tr(
                    'Corporate kitchens, recurring caterers, goods donors, and individual event organisers publish food servings or essential goods and manage direct pickups.',
                    'நிறுவன சமையலறைகள், கேட்டரர்கள், பொருள் நன்கொடையாளர்கள் மற்றும் நிகழ்வு ஏற்பாட்டாளர்கள் உணவு மற்றும் பொருட்களைப் பதிவிட்டு நேரடியாக ஒப்படைக்கலாம்.',
                  )}
                </p>
                <Link
                  to="/register?type=PROVIDER"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#126B43] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> {tr('Register Provider →', 'Provider பதிவு செய்க →')}
                </Link>
              </div>

              <div className="rounded-xl border border-[#E5E9E6] bg-[#F7F8F6]/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                  <Users className="h-4 w-4 text-[#126B43]" />
                  Charitable Trust / NGO
                </div>
                <p className="text-xs text-[#64716D] leading-relaxed">
                  {tr(
                    'Registered NGOs discover district-prioritised food and goods donations, confirm handovers, log community distributions, and manage official UPI/bank instructions.',
                    'பதிவு செய்யப்பட்ட NGOs தங்கள் மாவட்டத்தில் உள்ள உணவு மற்றும் பொருட்களைப் பெற்று, ஒப்படைப்பை உறுதி செய்து விநியோகத்தைப் பதிவு செய்யலாம்.',
                  )}
                </p>
                <Link
                  to="/register?type=NGO"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#126B43] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> {tr('Register Trust / NGO →', 'Trust / NGO பதிவு செய்க →')}
                </Link>
              </div>
            </div>

            <div className="rounded-lg border border-[#E5E9E6] bg-[#FAFDF9] p-4 text-xs text-[#46524E] space-y-1">
              <p className="font-semibold text-navy-900">
                {tr('Genuine Document Verification Workflow', 'உண்மையான ஆவண Verification செயல்முறை')}
              </p>
              <p>
                {tr(
                  'All newly registered providers and NGOs begin in Pending status. Authorised Administrators review private verification documents before approving accounts for full coordination access.',
                  'புதிதாகப் பதிவு செய்யும் Providers மற்றும் NGOs Pending நிலையில் தொடங்கும். Admin உங்கள் ஆவணங்களைச் சரிபார்த்து அனுமதித்த பிறகே அனைத்து வசதிகளும் செயல்படும்.',
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
