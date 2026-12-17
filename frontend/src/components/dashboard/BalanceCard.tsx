import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Wallet } from 'lucide-react';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';

interface BalanceCardProps {
  balance: number | null | undefined;
  accountId: number | null | undefined;
  isLoading: boolean;
  isError: boolean;
  hidden: boolean;
  onTogglePrivacy: () => void;
  onRetry: () => void;
}

export function BalanceCard({
  balance,
  accountId,
  isLoading,
  isError,
  hidden,
  onTogglePrivacy,
  onRetry,
}: BalanceCardProps) {
  return (
    <section
      aria-label="Available balance"
      className="relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-slate-800/80 bg-gradient-to-br from-[#0F172A] via-[#0F172A] to-[#0B221E] p-5 text-white shadow-[var(--shadow-card)] dark:border-[#263449] dark:from-[#111C2E] dark:via-[#111C2E] dark:to-[#0D2322]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#059669]/20 blur-2xl"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px] font-medium text-slate-300">
          <Wallet className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
          <span className="whitespace-nowrap">Available Balance</span>
        </div>

        <button
          type="button"
          onClick={onTogglePrivacy}
          aria-label={hidden ? 'Reveal monetary values' : 'Hide monetary values'}
          aria-pressed={hidden}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          {hidden ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      <div className="relative z-10 my-3">
        {isLoading ? (
          <Skeleton className="h-9 w-36 bg-slate-800" />
        ) : isError ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-rose-300">Balance unavailable</p>
            <Button size="sm" variant="outline" onClick={onRetry} className="border-slate-700 text-white hover:bg-slate-800">
              Retry
            </Button>
          </div>
        ) : (
          <p className="tabular-nums truncate text-[28px] font-bold tracking-tight text-white sm:text-[32px]">
            {formatCurrency(balance ?? 0, hidden)}
          </p>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2 text-xs text-slate-300">
        <span className="truncate font-mono">{maskAccountReference(accountId)}</span>
        <Link
          to="/transfer"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#34D399] hover:underline"
        >
          <span>Transfer</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
