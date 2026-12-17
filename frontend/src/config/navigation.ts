import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Cpu,
  LayoutDashboard,
  PieChart,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  UserCog,
  Users,
} from 'lucide-react';
import type { RoleNavigationMap } from '@/types/navigation';
import type { UserRole } from '@/types/auth';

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
        { id: 'cust-overview', label: 'Overview', to: '/customer', icon: LayoutDashboard, available: true },
        { id: 'cust-tx', label: 'Transactions', to: '/transactions', icon: ReceiptText, available: true },
        { id: 'cust-transfer', label: 'Transfer Money', to: '/transfer', icon: ArrowLeftRight, available: true },
      ],
    },
    {
      id: 'customer-insights',
      label: 'INSIGHTS',
      items: [
        { id: 'cust-360', label: 'My Analytics', to: '/my-analytics', icon: BarChart3, available: true },
        { id: 'cust-activity', label: 'Financial Activity', to: '/analytics', icon: Activity, available: true },
        { id: 'cust-risk', label: 'Risk Alerts', to: '/risk-alerts', icon: ShieldAlert, available: true },
      ],
    },
    {
      id: 'customer-intelligence',
      label: 'INTELLIGENCE',
      items: [
        { id: 'cust-assistant', label: 'AI Assistant', to: '/assistant', icon: Sparkles, available: true },
      ],
    },
    {
      id: 'customer-account',
      label: 'ACCOUNT',
      items: [
        { id: 'cust-account', label: 'My Account', to: '/account', icon: UserCircle2, available: true },
        { id: 'cust-profile', label: 'Profile', to: '/profile', icon: UserCog, available: true },
        { id: 'cust-settings', label: 'Settings', to: '/settings', icon: Settings, available: true },
      ],
    },
  ],
  ADMIN: [
    {
      id: 'admin-main',
      label: 'MAIN',
      items: [
        { id: 'adm-overview', label: 'Overview', to: '/admin', icon: LayoutDashboard, available: true },
        { id: 'adm-tx', label: 'Transactions', to: '/transactions', icon: ReceiptText, available: true },
      ],
    },
    {
      id: 'admin-intelligence',
      label: 'FINANCIAL INTELLIGENCE',
      items: [
        { id: 'adm-analytics', label: 'Financial Analytics', to: '/analytics', icon: BarChart3, available: true },
        { id: 'adm-customers', label: 'Customer 360', to: '/customers', icon: Users, available: true },
        { id: 'adm-segments', label: 'Customer Segments', to: '/segments', icon: PieChart, available: true },
        { id: 'adm-fraud', label: 'Fraud Monitoring', to: '/fraud-monitoring', icon: ShieldAlert, available: true },
        { id: 'adm-ml-perf', label: 'Model Performance', to: '/model-performance', icon: Cpu, available: true },
      ],
    },
    {
      id: 'admin-management',
      label: 'MANAGEMENT',
      items: [
        { id: 'adm-users', label: 'User Management', to: '/admin/users', icon: UserCog, available: true },
        { id: 'adm-security', label: 'Security Logs', to: '/admin/security-logs', icon: ShieldCheck, available: true },
      ],
    },
    {
      id: 'admin-ai',
      label: 'INTELLIGENCE',
      items: [
        { id: 'adm-assistant', label: 'AI Assistant', to: '/assistant', icon: Sparkles, available: true },
      ],
    },
    {
      id: 'admin-account',
      label: 'ACCOUNT',
      items: [
        { id: 'adm-profile', label: 'Profile', to: '/profile', icon: UserCircle2, available: true },
        { id: 'adm-settings', label: 'Settings', to: '/settings', icon: Settings, available: true },
      ],
    },
  ],
  ANALYST: [
    {
      id: 'analyst-main',
      label: 'MAIN',
      items: [
        { id: 'anl-overview', label: 'Overview', to: '/analyst', icon: LayoutDashboard, available: true },
        { id: 'anl-analytics', label: 'Financial Analytics', to: '/analytics', icon: BarChart3, available: true },
      ],
    },
    {
      id: 'analyst-insights',
      label: 'INSIGHTS',
      items: [
        { id: 'anl-segments', label: 'Customer Segments', to: '/segments', icon: PieChart, available: true },
        { id: 'anl-fraud', label: 'Fraud Analytics', to: '/fraud-monitoring', icon: ShieldAlert, available: true },
        { id: 'anl-ml-perf', label: 'Model Performance', to: '/model-performance', icon: Cpu, available: true },
      ],
    },
    {
      id: 'analyst-ai',
      label: 'INTELLIGENCE',
      items: [
        { id: 'anl-assistant', label: 'AI Assistant', to: '/assistant', icon: Sparkles, available: true },
      ],
    },
    {
      id: 'analyst-account',
      label: 'ACCOUNT',
      items: [
        { id: 'anl-profile', label: 'Profile', to: '/profile', icon: UserCircle2, available: true },
        { id: 'anl-settings', label: 'Settings', to: '/settings', icon: Settings, available: true },
      ],
    },
  ],
};
