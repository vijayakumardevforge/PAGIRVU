import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SharedAuditLogsView, SharedReportsPanel } from '../../components/common/SharedMonitoringViews';
import { useDemoApp } from '../../context/DemoAppContext';
import { useToast } from '../../context/ToastContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';

export const ManagerReportsPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      title="Platform Reports & Analytics"
      description="Charts and summaries across food, goods, organisation growth, and donor-reported vs. NGO-confirmed money."
    />
    <SharedReportsPanel />
  </div>
);

export const ManagerAuditLogsPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      title="Platform Audit Logs"
      description="Complete chronological log of important platform events."
    />
    <SharedAuditLogsView />
  </div>
);

export const ManagerSettingsPage: React.FC = () => {
  const { currentUser, runAsyncAction, refreshWorkspace } = useDemoApp();
  const { addToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (newPassword.length < 8) {
      const msg = 'New password must be at least 8 characters long.';
      setPasswordError(msg);
      addToast({ type: 'error', title: 'Password too short', description: msg });
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = 'New password and confirmation password do not match.';
      setPasswordError(msg);
      addToast({ type: 'error', title: 'Passwords do not match', description: msg });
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
        title="Manager / Owner Settings"
        description="Account security settings and live workspace synchronization."
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form
          onSubmit={handlePasswordChange}
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
        >
          <h2 className="text-[16px] font-semibold text-[#182329]">
            Change Account Password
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
              New Password (min 8 chars)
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
            Update Password
          </button>
        </form>

        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3">
          <h2 className="text-base font-semibold text-navy-900">Workspace Synchronization</h2>
          <p className="text-xs leading-relaxed text-[#64716D]">
            Reload live organisations, admin accounts, donation listings, requests, handovers, money
            records, and audit entries directly from the PostgreSQL database.
          </p>
          <button
            type="button"
            onClick={() => void refreshWorkspace()}
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-950 hover:bg-emerald-100"
          >
            Refresh PostgreSQL Workspace
          </button>
        </div>
      </div>
    </div>
  );
};
