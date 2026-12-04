import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SharedAuditLogsView, SharedReportsPanel } from '../../components/common/SharedMonitoringViews';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';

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
  const { currentUser, runAction, resetDemoData } = useDemoApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (newPassword.length < 8 || newPassword !== confirmPassword) return;
    const ok = runAction((s) => pagirvuMockService.changeDemoPassword(s, currentUser.id));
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
        description="Account security settings and demo environment reset."
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form
          onSubmit={handlePasswordChange}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-navy-900">
            Change Account Password (Simulated)
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
          >
            Update Password
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-navy-900">Prototype Demo Controls</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Restore all fictional organisations, listings, requests, handovers, money records, and
            audit entries back to their initial presentation seed state.
          </p>
          <button
            type="button"
            onClick={resetDemoData}
            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
          >
            Reset All Demo Data
          </button>
        </div>
      </div>
    </div>
  );
};
