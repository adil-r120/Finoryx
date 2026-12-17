import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Gift, Sparkles } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DateRangeFilter } from '@/components/dashboard/DateRangeFilter';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { ActivitySummary } from '@/components/dashboard/ActivitySummary';
import { CashFlowChart } from '@/components/charts/CashFlowChart';
import { RecentTransactions } from '@/components/transactions/RecentTransactions';
import { TransactionDetailsDrawer } from '@/components/transactions/TransactionDetailsDrawer';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useOptionalAssistant } from '@/hooks/useAssistant';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useAccountBalance } from '@/hooks/useAccountBalance';
import { useCustomerProfileAnalytics } from '@/hooks/useFinancialOverview';
import { useCashFlow } from '@/hooks/useCashFlow';
import { useTransactions } from '@/hooks/useTransactions';
import { resolveDatePreset } from '@/utils/dateRange';
import { formatCurrency } from '@/utils/formatCurrency';
import type { DatePreset } from '@/types/account';
import type { TransactionRecordDto } from '@/types/transaction';

export function CustomerDashboard() {
  const { user } = useAuth();
  const assistant = useOptionalAssistant();
  const { hidden, togglePrivacy } = usePrivacyMode();
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [selectedTx, setSelectedTx] = useState<TransactionRecordDto | null>(null);

  const range = resolveDatePreset(preset);
  const balanceQuery = useAccountBalance();
  const profileQuery = useCustomerProfileAnalytics(range.startDate, range.endDate);
  const cashFlowQuery = useCashFlow(range.startDate, range.endDate, 'DAILY');
  const transactionsQuery = useTransactions();

  if (!user) return null;

  const profile = profileQuery.data;

  return (
    <DashboardLayout title="Overview" breadcrumb="Personal Financial Workspace">
      <DashboardHeader
        greeting={`Welcome back, ${user.username}`}
        subtitle={`Financial activity for ${range.label.toLowerCase()} (${range.startDate} to ${range.endDate})`}
        actions={
          <>
            <DateRangeFilter value={preset} onChange={setPreset} />
            {assistant && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => assistant.openAssistant("Summarize this month's activity.")}
              >
                Summarize my activity
              </Button>
            )}
            <Link to="/transfer">
              <Button leftIcon={<ArrowLeftRight className="h-4 w-4" />}>
                Transfer Money
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <BalanceCard
          balance={balanceQuery.data?.amount}
          accountId={user.financialAccountId}
          isLoading={balanceQuery.isLoading}
          isError={balanceQuery.isError}
          hidden={hidden}
          onTogglePrivacy={togglePrivacy}
          onRetry={() => void balanceQuery.refetch()}
        />

        <FinancialSummaryCard
          label="Money Received"
          value={formatCurrency(profile?.totalIncoming ?? 0, hidden)}
          subtitle={`${profile?.receivedTransactionCount ?? 0} incoming (${range.label})`}
          icon={<ArrowDownLeft className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
          isLoading={profileQuery.isLoading}
          isError={profileQuery.isError}
        />

        <FinancialSummaryCard
          label="Money Sent"
          value={formatCurrency(profile?.totalOutgoing ?? 0, hidden)}
          subtitle={`${profile?.sentTransactionCount ?? 0} outgoing (${range.label})`}
          icon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
          isLoading={profileQuery.isLoading}
          isError={profileQuery.isError}
        />

        <FinancialSummaryCard
          label="Total Incentives"
          value={formatCurrency(profile?.totalIncentives ?? 0, hidden)}
          subtitle={`Earned rewards (${range.label})`}
          icon={<Gift className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
          isLoading={profileQuery.isLoading}
          isError={profileQuery.isError}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CashFlowChart
            points={cashFlowQuery.data?.cashFlow ?? []}
            periodLabel={range.label}
            isLoading={cashFlowQuery.isLoading}
            isError={cashFlowQuery.isError}
            hidden={hidden}
            onRetry={() => void cashFlowQuery.refetch()}
          />
        </div>

        <div className="lg:col-span-4">
          <ActivitySummary
            totalIncoming={profile?.totalIncoming ?? 0}
            totalOutgoing={profile?.totalOutgoing ?? 0}
            totalIncentives={profile?.totalIncentives ?? 0}
            transactionCount={profile?.transactionCount ?? 0}
            isLoading={profileQuery.isLoading}
            hidden={hidden}
          />
        </div>
      </div>

      <div className="mt-6">
        <RecentTransactions
          transactions={transactionsQuery.data ?? []}
          ownedAccountId={user.financialAccountId}
          isLoading={transactionsQuery.isLoading}
          isError={transactionsQuery.isError}
          hidden={hidden}
          onSelect={setSelectedTx}
          onRetry={() => void transactionsQuery.refetch()}
        />
      </div>

      <TransactionDetailsDrawer
        transaction={selectedTx}
        ownedAccountId={user.financialAccountId}
        hidden={hidden}
        onClose={() => setSelectedTx(null)}
      />
    </DashboardLayout>
  );
}
