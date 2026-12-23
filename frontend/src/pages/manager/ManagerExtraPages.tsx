import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SharedAuditLogsView, SharedReportsPanel } from '../../components/common/SharedMonitoringViews';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';
import { validatePasswordStrength } from '../../utils/validation';

export const ManagerReportsPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Platform Reports & Analytics', 'தள அறிக்கைகள் & பகுப்பாய்வு')}
        description={tr(
          'Charts and summaries across food, goods, organisation growth, and donor-reported vs. NGO-confirmed money.',
          'உணவு, பொருட்கள், நிறுவன வளர்ச்சி மற்றும் பணப் பதிவுகளின் வரைபடங்கள் மற்றும் சுருக்கம்.',
        )}
      />
      <SharedReportsPanel />
    </div>
  );
};

export const ManagerAuditLogsPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Platform Audit Logs', 'தள Audit பதிவுகள்')}
        description={tr(
          'Complete chronological log of important platform events.',
          'தளத்தின் முக்கிய செயல்பாடுகளின் காலவரிசைப் பதிவு.',
        )}
      />
      <SharedAuditLogsView />
    </div>
  );
};

export const ManagerSettingsPage: React.FC = () => {
  const { currentUser, runAsyncAction, refreshWorkspace } = useDemoApp();
  const { tr } = useLanguage();
  const { addToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const pwdErr = validatePasswordStrength(newPassword, 'New Password');
    if (pwdErr) {
      setPasswordError(pwdErr);
      addToast({ type: 'error', title: tr('Invalid Password', 'Password விதி'), description: pwdErr });
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = tr(
        'New password and confirmation password do not match.',
        'புதிய Password மற்றும் Confirm Password பொருந்தவில்லை.',
      );
      setPasswordError(msg);
      addToast({ type: 'error', title: tr('Passwords do not match', 'Password பொருந்தவில்லை'), description: msg });
      return;
    }
    setPasswordError('');
    const ok = await runAsyncAction(() =>
      pagirvuApiService.changePassword(currentPassword, newPassword),
    );
    if (ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Manager / Owner Settings', 'Manager / Owner அமைப்புகள்')}
        description={tr(
          'Account security settings and live workspace synchronization.',
          'கணக்கு பாதுகாப்பு அமைப்புகள் மற்றும் நேரடி தரவுப் புதுப்பிப்பு.',
        )}
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form
          onSubmit={handlePasswordChange}
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
        >
          <h2 className="text-[16px] font-semibold text-[#182329]">
            {tr('Change Account Password', 'Password மாற்றம்')}
          </h2>
          {passwordError && (
            <div
              role="alert"
              className="rounded-lg border border-[#F4C8C4] bg-[#FCE5E3] px-3 py-2 text-[12px] font-medium text-[#B83D35]"
            >
              {passwordError}
            </div>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[#182329]">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setPasswordError('');
              }}
              className="pg-input mt-1"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#182329]">
              {tr('New Password (min 8 chars)', 'New Password (குறைந்தது 8 எழுத்துகள்)')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setPasswordError('');
              }}
              className="pg-input mt-1"
            />
            <p className="mt-1 text-[11px] text-[#64716D]">
              {tr(
                'At least 8 chars, 1 uppercase (A-Z) & 1 special character (@, #, $, !).',
                'குறைந்தது 8 எழுத்துகள், 1 பெரிய எழுத்து (A-Z) மற்றும் 1 சிறப்புக் குறியீடு (@, #, $, !).',
              )}
            </p>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#182329]">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setPasswordError('');
              }}
              className="pg-input mt-1"
            />
          </div>
          <button type="submit" className="pg-btn-primary text-[13px]">
            {tr('Update Password', 'Password புதுப்பி')}
          </button>
        </form>

        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3">
          <h2 className="text-base font-semibold text-navy-900">
            {tr('Workspace Synchronization', 'பக்கத்தை புதுப்பிக்க')}
          </h2>
          <p className="text-xs leading-relaxed text-[#64716D]">
            {tr(
              'Reload live organisations, admin accounts, donation listings, requests, handovers, money records, and audit entries for your workspace.',
              'நிறுவனங்கள், Admin கணக்குகள், நன்கொடைகள் மற்றும் Audit பதிவுகளைப் புதிதாக ஏற்றவும்.',
            )}
          </p>
          <button
            type="button"
            onClick={() => void refreshWorkspace()}
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-950 hover:bg-emerald-100"
          >
            {tr('Refresh Workspace Data', 'தரவைப் புதுப்பி')}
          </button>
        </div>
      </div>
    </div>
  );
};
