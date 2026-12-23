import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { validatePasswordStrength } from '../../utils/validation';

export const ResetPasswordPage: React.FC = () => {
  const { runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') ?? '').trim();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!token) {
      setFormError(
        tr(
          'Missing or invalid password reset link. Please request a new reset email.',
          'Password reset link தவறானது அல்லது காலாவதியானது. புதிய link கோரவும்.',
        ),
      );
      return;
    }

    const pwdErr = validatePasswordStrength(newPassword, 'New Password');
    if (pwdErr) {
      setFormError(pwdErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError(
        tr(
          'New Password and Confirm Password do not match.',
          'புதிய Password மற்றும் Confirm Password பொருந்தவில்லை.',
        ),
      );
      return;
    }

    setSubmitting(true);
    const ok = await runAsyncAction(
      async () => {
        try {
          return await pagirvuApiService.resetPassword(token, newPassword);
        } catch (err) {
          setFormError(
            err instanceof Error && err.message
              ? err.message
              : tr(
                  'This reset link is invalid or expired. Please request a new one.',
                  'இந்த reset link தவறானது அல்லது காலாவதியாகிவிட்டது. புதிய link கோரவும்.',
                ),
          );
          throw err;
        }
      },
      { skipSync: true },
    );
    setSubmitting(false);

    if (ok) {
      setNewPassword('');
      setConfirmPassword('');
      setResetDone(true);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800">
          <Lock className="h-3.5 w-3.5" />
          {tr('Set New Password', 'புதிய Password அமைக்கவும்')}
        </div>
        <h1 className="mt-2 text-2xl font-bold text-navy-900">
          {tr('Reset Account Password', 'கணக்கு Password-ஐ மாற்றுக')}
        </h1>

        {resetDone ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="font-semibold">
                    {tr('Password updated successfully!', 'Password வெற்றிகரமாக மாற்றப்பட்டது!')}
                  </p>
                  <p className="mt-1">
                    {tr(
                      'All older signed-in sessions have been signed out for security. You can now sign in with your new password.',
                      'பாதுகாப்பிற்காக பழைய அமர்வுகள் வெளியேற்றப்பட்டுள்ளன. இப்போது உங்கள் புதிய Password மூலம் Login செய்யலாம்.',
                    )}
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
            >
              {tr('Continue to Sign In', 'Login பக்கத்திற்குச் செல்லவும்')}
            </Link>
          </div>
        ) : !token ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {tr(
                'No reset token was found in this URL. Please use the link from your email or request a new password reset link.',
                'இந்த URL-ல் reset token இல்லை. Email-ல் உள்ள link-ஐப் பயன்படுத்தவும் அல்லது புதிய reset link கோரவும்.',
              )}
            </div>
            <Link
              to="/forgot-password"
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837]"
            >
              {tr('Request New Reset Link', 'புதிய Reset Link கோருக')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="reset-new-password" className="block text-xs font-medium text-[#46524E]">
                {tr('New Password (min 8 chars) *', 'புதிய Password (குறைந்தது 8 எழுத்துகள்) *')}
              </label>
              <div className="relative mt-1">
                <input
                  id="reset-new-password"
                  name="newPassword"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#D8DFDA] px-3.5 py-2.5 pr-10 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder={tr('Enter new password', 'புதிய Password உள்ளிடவும்')}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-[#7E8985] hover:text-[#64716D]"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#64716D]">
                {tr(
                  'Include at least 8 characters, 1 uppercase letter (A-Z), and 1 special character (e.g. @, #, $, !).',
                  'குறைந்தது 8 எழுத்துகள், 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (எ.கா: @, #, $, !) இருக்க வேண்டும்.',
                )}
              </p>
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="block text-xs font-medium text-[#46524E]">
                {tr('Confirm New Password *', 'புதிய Password உறுதிசெய்க *')}
              </label>
              <div className="relative mt-1">
                <input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#D8DFDA] px-3.5 py-2.5 pr-10 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder={tr('Re-enter new password', 'புதிய Password-ஐ மீண்டும் உள்ளிடவும்')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-[#7E8985] hover:text-[#64716D]"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] transition-colors disabled:opacity-60"
            >
              {submitting
                ? tr('Updating Password...', 'Password மாற்றப்படுகிறது...')
                : tr('Reset Password', 'Password மாற்றுக')}
            </button>

            <div className="pt-1 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126B43] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {tr('Back to Sign In', 'Login பக்கத்திற்குத் திரும்பு')}
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
