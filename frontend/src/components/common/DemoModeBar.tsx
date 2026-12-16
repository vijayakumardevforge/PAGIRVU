import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Database, LogOut, RefreshCw } from 'lucide-react';
import { useDemoApp } from '../../context/DemoAppContext';
import { ROLE_LABELS } from '../../utils/format';

export const DemoModeBar: React.FC = () => {
  const { currentUser, isSyncing, refreshWorkspace, logoutSession } = useDemoApp();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logoutSession();
    navigate('/login');
  };

  return (
    <div className="border-b border-[#E5E9E6] bg-[#F1F4F1] px-4 py-1.5 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 text-[#5B6763]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DFF2E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#176B3C] border border-[#C6E6CC]">
            <Database className="h-3 w-3" />
            PostgreSQL Connected
          </span>
          <span className="hidden sm:inline">
            Live Spring Boot API · Direct bank/UPI coordination without platform escrow
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUser ? (
            <>
              <span className="text-[12px] text-[#46524E]">
                Signed in as <strong className="text-[#182329]">{currentUser.fullName}</strong> (
                {ROLE_LABELS[currentUser.role]})
              </span>
              <button
                type="button"
                onClick={() => void refreshWorkspace()}
                disabled={isSyncing}
                className="inline-flex items-center gap-1 rounded-md border border-[#D4DCD7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#182329] hover:bg-[#F7F8F6] transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 text-[#64716D] ${isSyncing ? 'animate-spin' : ''}`} />
                Sync
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1 rounded-md border border-[#D4DCD7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#B83D35] hover:bg-[#FCE5E3]/40 transition-colors"
              >
                <LogOut className="h-3 w-3" />
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-md border border-[#D4DCD7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#182329] hover:bg-[#F7F8F6]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-[#126B43] px-2.5 py-1 text-[12px] font-medium text-white hover:bg-[#0E5837]"
              >
                Register Organisation
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
