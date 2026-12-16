import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useDemoApp } from '../context/DemoAppContext';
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
  const { currentUser } = useDemoApp();
  const location = useLocation();
  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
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
