import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  PieChart,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import type { NavGroupConfig, RoleNavigationMap } from '@/types/navigation';
import { ROLE_PRIVILEGES_BY_ROLE, type UserRole } from '@/types/auth';

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  CUSTOMER: '/customer',
  ADMIN: '/admin',
  ANALYST: '/analyst',
};

export const ROLE_NAVIGATION: RoleNavigationMap = {
  CUSTOMER: [
    {
      id: 'customer-main',
      label: 'MAIN',
      items: [
        { id: 'cust-overview', label: 'Overview', to: '/customer', icon: LayoutDashboard, available: true, requiredPrivilege: 'OWN_ACCOUNT_VIEW' },
        { id: 'cust-tx', label: 'Transactions', to: '/transactions', icon: ReceiptText, available: true, requiredPrivilege: 'OWN_TRANSFERS_EXECUTE' },
        { id: 'cust-transfer', label: 'Transfer Money', to: '/transfer', icon: ArrowLeftRight, available: true, requiredPrivilege: 'OWN_TRANSFERS_EXECUTE' },
      ],
    },
    {
      id: 'customer-insights',
      label: 'INSIGHTS',
      items: [
        { id: 'cust-360', label: 'My Analytics', to: '/my-analytics', icon: BarChart3, available: true, requiredPrivilege: 'OWN_ANALYTICS_VIEW' },
        { id: 'cust-risk', label: 'Risk Alerts', to: '/risk-alerts', icon: ShieldAlert, available: true, requiredPrivilege: 'OWN_ANALYTICS_VIEW' },
      ],
    },
  ],
  ADMIN: [
    {
      id: 'admin-main',
      label: 'MAIN',
      items: [
        { id: 'adm-overview', label: 'Overview', to: '/admin', icon: LayoutDashboard, available: true, requiredPrivilege: 'PLATFORM_ANALYTICS_VIEW' },
        { id: 'adm-tx', label: 'Transactions', to: '/transactions', icon: ReceiptText, available: true, requiredPrivilege: 'CUSTOMER_360_VIEW' },
      ],
    },
    {
      id: 'admin-intelligence',
      label: 'FINANCIAL INTELLIGENCE',
      items: [
        { id: 'adm-analytics', label: 'Financial Analytics', to: '/analytics', icon: BarChart3, available: true, requiredPrivilege: 'PLATFORM_ANALYTICS_VIEW' },
        { id: 'adm-customers', label: 'Customer 360', to: '/customers', icon: Users, available: true, requiredPrivilege: 'CUSTOMER_360_VIEW' },
        { id: 'adm-segments', label: 'Customer Segments', to: '/segments', icon: PieChart, available: true, requiredPrivilege: 'PLATFORM_ANALYTICS_VIEW' },
        { id: 'adm-fraud', label: 'Fraud Monitoring', to: '/fraud-monitoring', icon: ShieldAlert, available: true, requiredPrivilege: 'FRAUD_MONITORING_ADMIN' },
      ],
    },
    {
      id: 'admin-management',
      label: 'MANAGEMENT',
      items: [
        { id: 'adm-users', label: 'User Management', to: '/admin/users', icon: UserCog, available: true, requiredPrivilege: 'USER_MANAGEMENT' },
        { id: 'adm-security', label: 'Security Logs', to: '/admin/security-logs', icon: ShieldCheck, available: true, requiredPrivilege: 'SECURITY_AUDIT_VIEW' },
      ],
    },
  ],
  ANALYST: [
    {
      id: 'analyst-main',
      label: 'MAIN',
      items: [
        { id: 'anl-overview', label: 'Overview', to: '/analyst', icon: LayoutDashboard, available: true, requiredPrivilege: 'AGGREGATE_ANALYTICS_VIEW' },
        { id: 'anl-analytics', label: 'Financial Analytics', to: '/analytics', icon: BarChart3, available: true, requiredPrivilege: 'AGGREGATE_ANALYTICS_VIEW' },
      ],
    },
    {
      id: 'analyst-insights',
      label: 'INSIGHTS',
      items: [
        { id: 'anl-segments', label: 'Customer Segments', to: '/segments', icon: PieChart, available: true, requiredPrivilege: 'PSEUDONYMIZED_INSIGHTS_VIEW' },
        { id: 'anl-fraud', label: 'Fraud Analytics', to: '/fraud-monitoring', icon: ShieldAlert, available: true, requiredPrivilege: 'FRAUD_MONITORING_VIEW' },
      ],
    },
  ],
};

export function getFilteredNavigation(role: UserRole, privileges?: string[]): NavGroupConfig[] {
  const groups = ROLE_NAVIGATION[role] ?? [];
  const effectivePrivileges =
    privileges && privileges.length > 0 ? privileges : (ROLE_PRIVILEGES_BY_ROLE[role] ?? []);

  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.requiredPrivilege || effectivePrivileges.includes(item.requiredPrivilege)
      ),
    }))
    .filter((group) => group.items.length > 0);
}
