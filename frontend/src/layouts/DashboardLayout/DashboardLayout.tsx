import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Coins,
  FileCheck2,
  HandHeart,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  PlusCircle,
  Settings,
  ShieldCheck,
  Truck,
  UserCog,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { DemoModeBar } from '../../components/common/DemoModeBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useDemoApp } from '../../context/DemoAppContext';
import { pagirvuMockService } from '../../services/mock/pagirvuMockService';
import { UserRole } from '../../types';
import { ROLE_LABELS } from '../../utils/format';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  end?: boolean;
}

const SIDEBAR_BY_ROLE: Record<UserRole, NavItem[]> = {
  MANAGER_OWNER: [
    { to: '/manager', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/manager/admins', label: 'Admin Management', icon: UserCog },
    { to: '/manager/organisations', label: 'Organisations', icon: Building2 },
    { to: '/manager/donations', label: 'Donation Overview', icon: HandHeart },
    { to: '/manager/reports', label: 'Reports', icon: BarChart3 },
    { to: '/manager/audit-logs', label: 'Audit Logs', icon: Activity },
    { to: '/manager/settings', label: 'Settings', icon: Settings },
  ],
  ADMIN: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/verification', label: 'Organisation Verification', icon: ShieldCheck },
    { to: '/admin/providers', label: 'Providers', icon: Building2 },
    { to: '/admin/ngos', label: 'NGOs', icon: Users },
    { to: '/admin/food-donations', label: 'Food Donations', icon: Utensils },
    { to: '/admin/goods-donations', label: 'Goods Donations', icon: Package },
    { to: '/admin/money-records', label: 'Money Records', icon: Coins },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/audit-history', label: 'Audit History', icon: Activity },
    { to: '/admin/profile', label: 'Profile', icon: UserCog },
  ],
  PROVIDER: [
    { to: '/provider', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/provider/food-donations', label: 'Food Donations', icon: Utensils, end: true },
    { to: '/provider/food-donations/new', label: 'Add Food Donation', icon: PlusCircle },
    { to: '/provider/goods-donations', label: 'Goods Donations', icon: Package, end: true },
    { to: '/provider/goods-donations/new', label: 'Add Goods Donation', icon: PackagePlus },
    { to: '/provider/requirements', label: 'NGO Requirements', icon: ClipboardList },
    { to: '/provider/requests', label: 'Donation Requests', icon: CheckSquare },
    { to: '/provider/handovers', label: 'Handover Management', icon: Truck },
    { to: '/provider/money', label: 'Money Contributions', icon: Coins },
    { to: '/provider/history', label: 'Donation History', icon: History },
    { to: '/provider/profile', label: 'Organisation Profile', icon: Building2 },
  ],
  NGO: [
    { to: '/ngo', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/ngo/available-food', label: 'Available Food', icon: Utensils },
    { to: '/ngo/available-goods', label: 'Available Goods', icon: Package },
    { to: '/ngo/food-requirements', label: 'Food Requirements', icon: ClipboardList },
    { to: '/ngo/goods-requirements', label: 'Goods Requirements', icon: FileCheck2 },
    { to: '/ngo/requests', label: 'Donation Requests', icon: CheckSquare },
    { to: '/ngo/incoming-donations', label: 'Incoming Donations', icon: Truck },
    { to: '/ngo/handover-confirmation', label: 'Handover Confirmation', icon: ClipboardCheck },
    { to: '/ngo/money', label: 'Money Contributions', icon: Coins },
    { to: '/ngo/distribution', label: 'Distribution Records', icon: HandHeart },
    { to: '/ngo/history', label: 'Donation History', icon: History },
    { to: '/ngo/profile', label: 'Organisation Profile', icon: Building2 },
  ],
};

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { currentUser, currentOrganisation, runAction } = useDemoApp();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const navItems = SIDEBAR_BY_ROLE[currentUser.role];

  const handleLogout = () => {
    const ok = runAction((s) => pagirvuMockService.logout(s));
    if (ok) navigate('/login');
  };

  const renderNavContent = (onItemClick?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <BrandLogo to="/" dark />
        {onItemClick && (
          <button
            type="button"
            onClick={onItemClick}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="border-b border-slate-800/80 bg-navy-950/40 px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
          {ROLE_LABELS[currentUser.role]}
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">
          {currentOrganisation ? currentOrganisation.name : currentUser.fullName}
        </p>
        <p className="truncate text-xs text-slate-400">{currentUser.email}</p>
        {currentOrganisation && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <StatusBadge status={currentOrganisation.verificationStatus} />
            <StatusBadge status={currentOrganisation.organisationStatus} />
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onItemClick}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-forest-900 text-white shadow-sm ring-1 ring-forest-700'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-950/50 hover:text-rose-200 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <DemoModeBar />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 bg-navy-900 lg:block">
          <div className="sticky top-0 h-screen">{renderNavContent()}</div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-navy-950/60"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-10 w-72 bg-navy-900">
              {renderNavContent(() => setSidebarOpen(false))}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="text-sm font-medium text-slate-700">
                <span className="font-bold text-forest-900">Pagirvu</span>
                <span className="mx-2 text-slate-300">|</span>
                <span className="text-slate-600">
                  {currentOrganisation ? currentOrganisation.name : ROLE_LABELS[currentUser.role]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-slate-500 sm:inline">
                Signed in as <strong className="text-navy-900">{currentUser.fullName}</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
              <Outlet key={currentUser.id} />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};
