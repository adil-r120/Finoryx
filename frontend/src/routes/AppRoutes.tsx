import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_HOME_ROUTES } from '@/config/navigation';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { PageLoading } from '@/components/common/PageLoading';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { SessionExpiredPage } from '@/pages/auth/SessionExpiredPage';
import { CustomerDashboard } from '@/pages/dashboard/CustomerDashboard';
import { AdminDashboard } from '@/pages/dashboard/AdminDashboard';
import { AnalystDashboard } from '@/pages/dashboard/AnalystDashboard';
import { TransactionsPage } from '@/pages/transactions/TransactionsPage';
import { TransferMoneyPage } from '@/pages/transfers/TransferMoneyPage';
import { MyAccountPage } from '@/pages/accounts/MyAccountPage';
import { UnauthorizedPage } from '@/pages/errors/UnauthorizedPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';

const FinancialAnalyticsPage = lazy(() =>
  import('@/pages/analytics/FinancialAnalyticsPage').then((m) => ({
    default: m.FinancialAnalyticsPage,
  }))
);
const CustomerSegmentsPage = lazy(() =>
  import('@/pages/analytics/CustomerSegmentsPage').then((m) => ({
    default: m.CustomerSegmentsPage,
  }))
);
const CustomerDirectoryPage = lazy(() =>
  import('@/pages/customers/CustomerDirectoryPage').then((m) => ({
    default: m.CustomerDirectoryPage,
  }))
);
const CustomerProfilePage = lazy(() =>
  import('@/pages/customers/CustomerProfilePage').then((m) => ({
    default: m.CustomerProfilePage,
  }))
);
const FraudMonitoringPage = lazy(() =>
  import('@/pages/fraud/FraudMonitoringPage').then((m) => ({
    default: m.FraudMonitoringPage,
  }))
);
const ModelPerformancePage = lazy(() =>
  import('@/pages/fraud/ModelPerformancePage').then((m) => ({
    default: m.ModelPerformancePage,
  }))
);
const MyRiskAlertsPage = lazy(() =>
  import('@/pages/fraud/MyRiskAlertsPage').then((m) => ({
    default: m.MyRiskAlertsPage,
  }))
);
const AssistantPage = lazy(() =>
  import('@/pages/assistant/AssistantPage').then((m) => ({
    default: m.AssistantPage,
  }))
);
const UserManagementPage = lazy(() =>
  import('@/pages/admin/UserManagementPage').then((m) => ({
    default: m.UserManagementPage,
  }))
);
const SecurityLogsPage = lazy(() =>
  import('@/pages/admin/SecurityLogsPage').then((m) => ({
    default: m.SecurityLogsPage,
  }))
);
const ProfilePage = lazy(() =>
  import('@/pages/profile/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
);
const SettingsPage = lazy(() =>
  import('@/pages/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  }))
);

function DashboardRedirect() {
  const { role } = useAuth();
  if (!role) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_HOME_ROUTES[role]} replace />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/session-expired" element={<SessionExpiredPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />

          <Route element={<RoleRoute allowedRoles={['CUSTOMER']} />}>
            <Route path="/customer" element={<CustomerDashboard />} />
            <Route path="/transfer" element={<TransferMoneyPage />} />
            <Route path="/my-analytics" element={<CustomerProfilePage />} />
            <Route path="/risk-alerts" element={<MyRiskAlertsPage />} />
            <Route path="/account" element={<MyAccountPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['CUSTOMER', 'ADMIN']} />}>
            <Route path="/transactions" element={<TransactionsPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/customers" element={<CustomerDirectoryPage />} />
            <Route path="/customers/:userId" element={<CustomerProfilePage />} />
            <Route path="/admin/users" element={<UserManagementPage />} />
            <Route path="/admin/security-logs" element={<SecurityLogsPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['ANALYST']} />}>
            <Route path="/analyst" element={<AnalystDashboard />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['ADMIN', 'ANALYST']} />}>
            <Route path="/segments" element={<CustomerSegmentsPage />} />
            <Route path="/fraud-monitoring" element={<FraudMonitoringPage />} />
            <Route path="/model-performance" element={<ModelPerformancePage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['CUSTOMER', 'ADMIN', 'ANALYST']} />}>
            <Route path="/analytics" element={<FinancialAnalyticsPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
