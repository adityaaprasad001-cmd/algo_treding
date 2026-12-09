import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { StrategiesPage } from '../features/strategies/StrategiesPage';
import { PositionsOrdersPage } from '../features/positions/PositionsOrdersPage';
import { TradeLogPage } from '../features/trade-log/TradeLogPage';
import { PerformancePage } from '../features/performance/PerformancePage';
import { RiskPage } from '../features/risk/RiskPage';
import { LogsPage } from '../features/logs/LogsPage';
import { RequireAuth } from '../modules/auth/components/RequireAuth';
import { PublicOnlyRoute } from '../modules/auth/components/PublicOnlyRoute';
import { LoginPage } from '../modules/auth/pages/LoginPage';
import { MfaPage } from '../modules/auth/pages/MfaPage';
import { ForgotPasswordPage } from '../modules/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../modules/auth/pages/ResetPasswordPage';
import { KycLayout } from '../modules/kyc/components/KycLayout';
import { KycOverviewPage } from '../modules/kyc/pages/KycOverviewPage';
import { PersonalDetailsPage } from '../modules/kyc/pages/PersonalDetailsPage';
import { IdentityPage } from '../modules/kyc/pages/IdentityPage';
import { AddressPage } from '../modules/kyc/pages/AddressPage';
import { BankDetailsPage } from '../modules/kyc/pages/BankDetailsPage';
import { ReviewPage } from '../modules/kyc/pages/ReviewPage';
import { StatusPage } from '../modules/kyc/pages/StatusPage';
import SecuritySettingsPage from '../modules/account-security/pages/SecuritySettingsPage';

/**
 * Route policy
 *  /login, /login/mfa, /forgot-password, /reset-password → public (redirect to terminal when authenticated)
 *  / (AppShell) + all existing trading routes, /kyc/**, /settings/security → RequireAuth
 *  Existing trading paths are preserved verbatim; unknown paths fall through to the Dashboard.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login/mfa" element={<MfaPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="/" element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="strategies" element={<StrategiesPage />} />
            <Route path="positions-orders" element={<PositionsOrdersPage />} />
            <Route path="trade-log" element={<TradeLogPage />} />
            <Route path="performance" element={<PerformancePage />} />
            <Route path="risk" element={<RiskPage />} />
            <Route path="logs" element={<LogsPage />} />
            <Route path="kyc" element={<KycLayout />}>
              <Route index element={<KycOverviewPage />} />
              <Route path="personal-details" element={<PersonalDetailsPage />} />
              <Route path="identity" element={<IdentityPage />} />
              <Route path="address" element={<AddressPage />} />
              <Route path="bank-details" element={<BankDetailsPage />} />
              <Route path="review" element={<ReviewPage />} />
              <Route path="status" element={<StatusPage />} />
            </Route>
            <Route path="settings/security" element={<SecuritySettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
