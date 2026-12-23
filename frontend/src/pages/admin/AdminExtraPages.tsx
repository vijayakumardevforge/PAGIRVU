import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  SharedAuditLogsView,
  SharedInquiriesView,
  SharedReportsPanel,
} from '../../components/common/SharedMonitoringViews';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { validatePasswordStrength } from '../../utils/validation';

export const AdminReportsPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Admin Monitoring Reports', 'Admin கண்காணிப்பு அறிக்கைகள்')}
        description={tr(
          'Platform activity summaries, category metrics, and reported vs. confirmed money charts.',
          'தள செயல்பாட்டுச் சுருக்கங்கள், வகை அளவீடுகள் மற்றும் தெரிவிக்கப்பட்ட vs உறுதிப்படுத்தப்பட்ட நிதி வரைபடங்கள்.',
        )}
      />
      <SharedReportsPanel />
    </div>
  );
};

export const AdminAuditHistoryPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Admin Audit History', 'Admin Audit வரலாறு')}
        description={tr(
          'Chronological log of verification decisions, status updates, and donation lifecycle actions.',
          'Verification முடிவுகள், Status புதுப்பிப்புகள் மற்றும் நன்கொடை செயல்பாடுகளின் காலவரிசைப் பதிவு.',
        )}
      />
      <SharedAuditLogsView title={tr('Audit History', 'Audit வரலாறு')} />
    </div>
  );
};

export const AdminInquiriesPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Contact & Support Inquiries', 'தொடர்பு & உதவி விசாரணைகள்')}
        description={tr(
          'View onboarding questions and support requests submitted by visitors and organisations on the Contact page.',
          'Contact பக்கத்தில் பார்வையாளர்கள் மற்றும் நிறுவனங்கள் அனுப்பிய கேள்விகள் மற்றும் உதவி கோரிக்கைகளைப் பார்க்கலாம்.',
        )}
      />
      <SharedInquiriesView />
    </div>
  );
};

export const AdminProfilePage: React.FC = () => {
  const { currentUser, runAsyncAction } = useDemoApp();
  const { tr } = useLanguage();
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwError, setPwError] = useState('');

  if (!currentUser) return null;

  const handlePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    const pwdErr = validatePasswordStrength(newPw, 'New Password');
    if (pwdErr) {
      setPwError(pwdErr);
      return;
    }
    const ok = await runAsyncAction(() => pagirvuApiService.changePassword(currentPw, newPw));
    if (ok) {
      setCurrentPw('');
      setNewPw('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Admin Profile', 'Admin Profile')}
        description={tr(
          'Account details and password settings for the active Admin session.',
          'செயலில் உள்ள Admin அமர்விற்கான கணக்கு விவரங்கள் மற்றும் Password அமைப்புகள்.',
        )}
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3 text-sm">
          <h2 className="text-base font-semibold text-navy-900">
            {tr('Admin Account Info', 'Admin கணக்கு விவரம்')}
          </h2>
          <div>
            <p className="text-xs text-[#64716D]">{tr('Full Name', 'முழுப் பெயர்')}</p>
            <p className="font-medium text-navy-900">{currentUser.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">
              {tr('Login Email (Read-only)', 'Login Email (படிக்க மட்டும்)')}
            </p>
            <p className="font-mono text-xs text-[#46524E]">{currentUser.email}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">{tr('Phone', 'தொலைபேசி எண்')}</p>
            <p className="font-medium text-navy-900">{currentUser.phone}</p>
          </div>
        </div>

        <form
          onSubmit={handlePw}
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
        >
          <h2 className="text-base font-semibold text-navy-900">
            {tr('Change Password', 'Password மாற்று')}
          </h2>
          {pwError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {pwError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#46524E]">Current Password</label>
            <input
              type="password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#46524E]">
              {tr('New Password (min 8 chars)', 'New Password (குறைந்தது 8 எழுத்துகள்)')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPw}
              onChange={(e) => {
                setNewPw(e.target.value);
                if (pwError) setPwError('');
              }}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#64716D]">
              {tr(
                'At least 8 chars, 1 uppercase letter (A-Z) and 1 special character (@, #, $, !).',
                'குறைந்தது 8 எழுத்துகள், 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (@, #, $, !).',
              )}
            </p>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
          >
            {tr('Change Password', 'Password மாற்று')}
          </button>
        </form>
      </div>
    </div>
  );
};
