import type { LucideIcon } from 'lucide-react';
import type { UserRole } from './auth';

export interface NavItemConfig {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  available: boolean;
  badgeText?: string;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export type RoleNavigationMap = Record<UserRole, NavGroupConfig[]>;
