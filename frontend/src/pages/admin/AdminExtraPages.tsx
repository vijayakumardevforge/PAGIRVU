import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SharedAuditLogsView, SharedReportsPanel } from '../../components/common/SharedMonitoringViews';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';

export const AdminReportsPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      title="Admin Monitoring Reports"
      description="Platform activity summaries, category metrics, and reported vs. confirmed money charts."
    />
    <SharedReportsPanel />
  </div>
);

export const AdminAuditHistoryPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      title="Admin Audit History"
      description="Chronological log of verification decisions, status updates, and donation lifecycle actions."
    />
    <SharedAuditLogsView title="Audit History" />
  </div>
);

export const AdminProfilePage: React.FC = () => {
  const { currentUser, runAsyncAction } = useDemoApp();
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');

  if (!currentUser) return null;

  const handlePw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) return;
    const ok = await runAsyncAction(() => pagirvuApiService.changePassword(currentPw, newPw));
    if (ok) {
      setCurrentPw('');
      setNewPw('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Profile"
        description="Account details and password settings for the active Admin session."
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-3 text-sm">
          <h2 className="text-base font-semibold text-navy-900">Admin Account Info</h2>
          <div>
            <p className="text-xs text-[#64716D]">Full Name</p>
            <p className="font-medium text-navy-900">{currentUser.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Login Email (Read-only)</p>
            <p className="font-mono text-xs text-[#46524E]">{currentUser.email}</p>
          </div>
          <div>
            <p className="text-xs text-[#64716D]">Phone</p>
            <p className="font-medium text-navy-900">{currentUser.phone}</p>
          </div>
        </div>

        <form
          onSubmit={handlePw}
          className="rounded-[10px] border border-[#E5E9E6] bg-white p-6 shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4"
        >
          <h2 className="text-base font-semibold text-navy-900">Change Password (Simulated)</h2>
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
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D8DFDA] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
          >
            Change Password
          </button>
        </form>
      </div>
    </div>
  );
};
