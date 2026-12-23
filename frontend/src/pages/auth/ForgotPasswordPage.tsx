import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { validateEmailFormat } from '../../utils/validation';

export const ForgotPasswordPage: React.FC = () => {
  const { runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const emailErr = validateEmailFormat(email, 'Email');
    if (emailErr) {
      setFormError(emailErr);
      return;
    }

    setSubmitting(true);
    const ok = await runAsyncAction(
      async () => {
        try {
          return await pagirvuApiService.requestPasswordReset(email);
        } catch (err) {
          const rawMsg = err instanceof Error ? err.message : '';
          let displayMsg = rawMsg;
          if (/not registered|no pagirvu account is registered/i.test(rawMsg)) {
            displayMsg = tr(
              'No Pagirvu account is registered with this email address.',
              'இந்த Email முகவரியில் Pagirvu கணக்கு எதுவும் பதிவு செய்யப்படவில்லை.',
            );
          } else if (/limit has ended/i.test(rawMsg)) {
            displayMsg = tr(
              'Your forgot password limit has ended for today. Please come back tomorrow.',
              'இன்றைய Forgot Password வரம்பு முடிந்துவிட்டது. தயவுசெய்து நாளை மீண்டும் முயற்சிக்கவும்.',
            );
          } else if (!displayMsg) {
            displayMsg = tr(
              'Unable to process your request right now. Please try again.',
              'உங்கள் கோரிக்கையை இப்போது செயல்படுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
            );
          }
          setFormError(displayMsg);
          throw err;
        }
      },
      { skipSync: true },
    );
    setSubmitting(false);

    if (ok) {
      setSubmitted(true);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-7 shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-800">
          <KeyRound className="h-3.5 w-3.5" />
          {tr('Account Recovery', 'கணக்கு மீட்பு')}
        </div>
        <h1 className="mt-2 text-2xl font-bold text-navy-900">
          {tr('Forgot Your Password?', 'Password மறந்துவிட்டதா?')}
        </h1>
        <p className="mt-1 text-xs text-[#64716D]">
          {tr(
            'Enter your registered account email address and we will send a single-use password reset link valid for 15 minutes.',
            'பதிவு செய்த உங்கள் Email முகவரியை உள்ளிடவும். 15 நிமிடங்கள் செல்லுபடியாகும் Password reset link அனுப்பப்படும்.',
          )}
        </p>

        {submitted ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    {tr('Check your email inbox', 'உங்கள் Email inbox-ஐச் சரிபார்க்கவும்')}
                  </p>
                  <p>
                    {tr(
                      `We sent a password reset link to ${email.trim()} (valid for 15 minutes). Please check your Inbox, Promotions, or Spam folder if you do not see it within a minute.`,
                      `${email.trim()} முகவரிக்கு Password reset link அனுப்பப்பட்டுள்ளது (15 நிமிடங்கள் செல்லுபடியாகும்). Inbox-ல் காணவில்லை என்றால் Promotions / Spam பகுதியையும் பார்க்கவும்.`,
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-semibold text-[#126B43] hover:underline"
              >
                {tr('Try another email address', 'வேறு Email-க்கு அனுப்பவும்')}
              </button>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {tr('Back to Sign In', 'Login பக்கத்திற்குத் திரும்பு')}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium text-[#46524E]">
                {tr('Registered Login Email *', 'பதிவு செய்த Login Email *')}
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7E8985]" />
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#D8DFDA] py-2.5 pl-9 pr-3.5 text-sm focus:border-forest-700 focus:outline-none"
                  placeholder="you@organisation.in"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#126B43] py-2.5 text-sm font-semibold text-white hover:bg-[#0E5837] transition-colors disabled:opacity-60"
            >
              {submitting
                ? tr('Sending Reset Link...', 'Reset Link அனுப்பப்படுகிறது...')
                : tr('Send Reset Link', 'Reset Link அனுப்பு')}
            </button>

            <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-3.5 py-2.5 text-[11px] text-[#64716D]">
              {tr(
                'Using Gmail? You can also click "Sign in with Google" directly on the login page anytime.',
                'Gmail பயன்படுத்துகிறீர்களா? Login பக்கத்தில் நேரடியாக "Sign in with Google" கிளிக் செய்தும் உள்நுழையலாம்.',
              )}
            </div>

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
