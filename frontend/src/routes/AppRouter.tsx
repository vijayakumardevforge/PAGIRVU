import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
import { useDemoApp } from '../context/DemoAppContext';
import { useLanguage } from '../context/LanguageContext';
import { DashboardLayout } from '../layouts/DashboardLayout/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout/PublicLayout';
import { UserRole } from '../types';

import { LandingPage } from '../pages/public/LandingPage';
import { AboutPage } from '../pages/public/AboutPage';
import { HowItWorksPage } from '../pages/public/HowItWorksPage';
import { ContactPage } from '../pages/public/ContactPage';
import { HelpFaqPage } from '../pages/public/HelpFaqPage';
import { PolicyPage } from '../pages/public/PolicyPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { AccessDeniedPage } from '../pages/errors/AccessDeniedPage';
import { NotFoundPage } from '../pages/errors/NotFoundPage';
import { OrganisationProfilePage } from '../pages/common/OrganisationProfilePage';

import { ManagerDashboard } from '../pages/manager/ManagerDashboard';
import { AdminManagementPage } from '../pages/manager/AdminManagementPage';
import { ManagerOrganisationsPage } from '../pages/manager/ManagerOrganisationsPage';
import { ManagerDonationsOverviewPage } from '../pages/manager/ManagerDonationsOverviewPage';
import {
  ManagerAuditLogsPage,
  ManagerReportsPage,
  ManagerSettingsPage,
} from '../pages/manager/ManagerExtraPages';

import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminVerificationPage } from '../pages/admin/AdminVerificationPage';
import { AdminDirectoryPage } from '../pages/admin/AdminDirectoryPage';
import { AdminOrganisationProfilePage } from '../pages/admin/AdminOrganisationProfilePage';
import {
  AdminFoodMonitoringPage,
  AdminGoodsMonitoringPage,
  AdminMoneyMonitoringPage,
} from '../pages/admin/AdminDonationMonitoringPages';
import {
  AdminAuditHistoryPage,
  AdminInquiriesPage,
  AdminProfilePage,
  AdminReportsPage,
} from '../pages/admin/AdminExtraPages';

import { ProviderDashboard } from '../pages/provider/ProviderDashboard';
import {
  ProviderAddFoodPage,
  ProviderFoodDetailPage,
  ProviderFoodDonationsPage,
} from '../pages/provider/ProviderFoodPages';
import {
  ProviderAddGoodsPage,
  ProviderGoodsDetailPage,
  ProviderGoodsDonationsPage,
} from '../pages/provider/ProviderGoodsPages';
import { ProviderNgoRequirementsPage } from '../pages/provider/ProviderNgoRequirementsPage';
import { ProviderRequestsPage } from '../pages/provider/ProviderRequestsPage';
import {
  ProviderHandoverPage,
  ProviderHistoryPage,
  ProviderMoneyPage,
} from '../pages/provider/ProviderWorkflowPages';

import { NgoDashboard } from '../pages/ngo/NgoDashboard';
import {
  NgoAvailableFoodPage,
  NgoAvailableGoodsPage,
} from '../pages/ngo/NgoAvailableOffersPages';
import {
  NgoFoodRequirementsPage,
  NgoGoodsRequirementsPage,
} from '../pages/ngo/NgoRequirementsPages';
import { NgoRequestsPage } from '../pages/ngo/NgoRequestsPage';
import {
  NgoHandoverConfirmationPage,
  NgoIncomingDonationsPage,
} from '../pages/ngo/NgoHandoverAndReceiptPages';
import {
  NgoDistributionRecordsPage,
  NgoHistoryPage,
  NgoMoneyContributionsPage,
} from '../pages/ngo/NgoMoneyAndDistributionPages';

const RequireRole: React.FC<{ role: UserRole; children: React.ReactElement }> = ({
  role,
  children,
}) => {
  const { currentUser, isInitializing, sessionError, refreshWorkspace, logoutSession } = useDemoApp();
  const { tr } = useLanguage();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] px-4">
        <div className="flex flex-col items-center gap-3 rounded-[10px] border border-[#E5E9E6] bg-white px-8 py-7 text-center shadow-[0_1px_2px_rgba(24,35,41,0.04)]">
          <Loader2 className="h-7 w-7 animate-spin text-[#126B43]" />
          <div>
            <p className="text-sm font-semibold text-[#182329]">
              {tr('Restoring Pagirvu Session', 'Pagirvu அமர்வு மீட்டெடுக்கப்படுகிறது')}
            </p>
            <p className="mt-0.5 text-xs text-[#64716D]">
              {tr(
                'Loading your workspace permissions and live records...',
                'உங்கள் பணியிட அனுமதிகள் மற்றும் நேரடிப் பதிவுகள் ஏற்றப்படுகின்றன...',
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser && sessionError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F6] px-4">
        <div className="w-full max-w-md rounded-[10px] border border-[#E5E9E6] bg-white p-6 text-center shadow-[0_1px_2px_rgba(24,35,41,0.04)] space-y-4">
          <div>
            <p className="text-base font-semibold text-[#182329]">
              {tr('Unable to Sync Workspace', 'பணியிடத்தை ஒத்திசைக்க முடியவில்லை')}
            </p>
            <p className="mt-1 text-xs text-[#64716D]">
              {sessionError}{' '}
              {tr(
                'Your login session is still saved — click Retry if the server was waking up.',
                'உங்கள் Login அமர்வு இன்னும் சேமிக்கப்பட்டுள்ளது — சேவையகம் தொடங்கிக் கொண்டிருந்தால் மீண்டும் முயற்சிக்கவும்.',
              )}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void refreshWorkspace()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E5837]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {tr('Retry Connection', 'மீண்டும் இணை')}
            </button>
            <button
              type="button"
              onClick={() => void logoutSession()}
              className="rounded-lg border border-[#D8DFDA] bg-white px-4 py-2 text-xs font-medium text-[#182329] hover:bg-[#F7F8F6]"
            >
              {tr('Sign In Again', 'மீண்டும் Login செய்')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (currentUser.role !== role) {
    return <AccessDeniedPage requiredRole={role} attemptedPath={location.pathname} />;
  }

  return children;
};

export const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/help" element={<HelpFaqPage />} />
        <Route path="/policy" element={<PolicyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Manager / Owner Routes */}
      <Route
        path="/manager"
        element={
          <RequireRole role="MANAGER_OWNER">
            <DashboardLayout />
          </RequireRole>
        }
      >
        <Route index element={<ManagerDashboard />} />
        <Route path="admins" element={<AdminManagementPage />} />
        <Route path="organisations" element={<ManagerOrganisationsPage />} />
        <Route path="donations" element={<ManagerDonationsOverviewPage />} />
        <Route path="reports" element={<ManagerReportsPage />} />
        <Route path="audit-logs" element={<ManagerAuditLogsPage />} />
        <Route path="settings" element={<ManagerSettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <RequireRole role="ADMIN">
            <DashboardLayout />
          </RequireRole>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="verification" element={<AdminVerificationPage />} />
        <Route path="organisations" element={<AdminDirectoryPage key="ALL" organisationType="ALL" />} />
        <Route path="organisations/:orgId" element={<AdminOrganisationProfilePage />} />
        <Route path="providers" element={<AdminDirectoryPage key="PROVIDER" organisationType="PROVIDER" />} />
        <Route path="ngos" element={<AdminDirectoryPage key="NGO" organisationType="NGO" />} />
        <Route path="food-donations" element={<AdminFoodMonitoringPage />} />
        <Route path="goods-donations" element={<AdminGoodsMonitoringPage />} />
        <Route path="money-records" element={<AdminMoneyMonitoringPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="audit-history" element={<AdminAuditHistoryPage />} />
        <Route path="inquiries" element={<AdminInquiriesPage />} />
        <Route path="profile" element={<AdminProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Donor / Provider Routes */}
      <Route
        path="/provider"
        element={
          <RequireRole role="PROVIDER">
            <DashboardLayout />
          </RequireRole>
        }
      >
        <Route index element={<ProviderDashboard />} />
        <Route path="food-donations" element={<ProviderFoodDonationsPage />} />
        <Route path="food-donations/new" element={<ProviderAddFoodPage />} />
        <Route path="food-donations/:id" element={<ProviderFoodDetailPage />} />
        <Route path="goods-donations" element={<ProviderGoodsDonationsPage />} />
        <Route path="goods-donations/new" element={<ProviderAddGoodsPage />} />
        <Route path="goods-donations/:id" element={<ProviderGoodsDetailPage />} />
        <Route path="requirements" element={<ProviderNgoRequirementsPage />} />
        <Route path="requests" element={<ProviderRequestsPage />} />
        <Route path="handovers" element={<ProviderHandoverPage />} />
        <Route path="money" element={<ProviderMoneyPage />} />
        <Route path="history" element={<ProviderHistoryPage />} />
        <Route path="profile" element={<OrganisationProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Trust / NGO Routes */}
      <Route
        path="/ngo"
        element={
          <RequireRole role="NGO">
            <DashboardLayout />
          </RequireRole>
        }
      >
        <Route index element={<NgoDashboard />} />
        <Route path="available-food" element={<NgoAvailableFoodPage />} />
        <Route path="available-goods" element={<NgoAvailableGoodsPage />} />
        <Route path="food-requirements" element={<NgoFoodRequirementsPage />} />
        <Route path="goods-requirements" element={<NgoGoodsRequirementsPage />} />
        <Route path="requests" element={<NgoRequestsPage />} />
        <Route path="incoming-donations" element={<NgoIncomingDonationsPage />} />
        <Route path="handover-confirmation" element={<NgoHandoverConfirmationPage />} />
        <Route path="money" element={<NgoMoneyContributionsPage />} />
        <Route path="distribution" element={<NgoDistributionRecordsPage />} />
        <Route path="history" element={<NgoHistoryPage />} />
        <Route path="profile" element={<OrganisationProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Fallback */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};
