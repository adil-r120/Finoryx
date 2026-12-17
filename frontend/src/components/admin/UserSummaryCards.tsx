import { ShieldCheck, UserCheck, Users, UserX } from 'lucide-react';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import type { AdminUserMetricsDto } from '@/types/admin';

interface UserSummaryCardsProps {
  summary?: AdminUserMetricsDto;
  isLoading: boolean;
  isError: boolean;
}

export function UserSummaryCards({ summary, isLoading, isError }: UserSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <FinancialSummaryCard
        label="Total Registered Users"
        value={String(summary?.totalUsers ?? 0)}
        subtitle={`${summary?.adminCount ?? 0} admins • ${summary?.customerCount ?? 0} customers`}
        icon={<Users className="h-4 w-4" />}
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Active Users"
        value={String(summary?.activeUsers ?? 0)}
        subtitle="Enabled for sign-in"
        icon={<UserCheck className="h-4 w-4" />}
        accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Disabled Users"
        value={String(summary?.disabledUsers ?? 0)}
        subtitle="Requires admin approval"
        icon={<UserX className="h-4 w-4" />}
        accentClass="bg-[var(--status-danger-soft)] text-[var(--status-danger)]"
        isLoading={isLoading}
        isError={isError}
      />
      <FinancialSummaryCard
        label="Customer Accounts"
        value={String(summary?.customerCount ?? 0)}
        subtitle="Linked to financial ledgers"
        icon={<ShieldCheck className="h-4 w-4" />}
        accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  );
}
