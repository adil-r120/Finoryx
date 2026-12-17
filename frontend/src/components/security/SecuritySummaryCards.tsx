import {
  KeyRound,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import type { SecurityAuditSummaryDto } from '@/types/security';

interface SecuritySummaryCardsProps {
  summary?: SecurityAuditSummaryDto;
  isLoading: boolean;
  isError: boolean;
}

export function SecuritySummaryCards({
  summary,
  isLoading,
  isError,
}: SecuritySummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <FinancialSummaryCard
        label="Successful Sign-ins"
        value={String(summary?.loginSuccessCount ?? 0)}
        icon={<LogIn className="h-4 w-4" />}
        accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Failed Sign-ins"
        value={String(summary?.loginFailedCount ?? 0)}
        icon={<ShieldAlert className="h-4 w-4" />}
        accentClass="bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Access Denied"
        value={String(summary?.accessDeniedCount ?? 0)}
        icon={<ShieldCheck className="h-4 w-4" />}
        accentClass="bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Account Status Changes"
        value={String(summary?.accountStatusChangeCount ?? 0)}
        icon={<UserCog className="h-4 w-4" />}
        accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Password Changes"
        value={String(summary?.passwordChangedCount ?? 0)}
        icon={<KeyRound className="h-4 w-4" />}
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Logout Events"
        value={String(summary?.logoutCount ?? 0)}
        icon={<LogOut className="h-4 w-4" />}
        accentClass="bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  );
}
