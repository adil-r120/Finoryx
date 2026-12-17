import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { TransferResponseDto } from '@/types/transaction';
import { formatCurrency } from '@/utils/formatCurrency';

export type TransferOutcomeKind = 'SUCCESS' | 'FAILED' | 'UNKNOWN';

interface TransferResultProps {
  outcome: TransferOutcomeKind;
  amount: number;
  response?: TransferResponseDto;
  errorMessage?: string | null;
  onRetrySameKey?: () => void;
  onReset: () => void;
}

export function TransferResult({
  outcome,
  amount,
  response,
  errorMessage,
  onRetrySameKey,
  onReset,
}: TransferResultProps) {
  if (outcome === 'SUCCESS' && response) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-positive-soft)] text-[var(--status-positive)]">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-[var(--text-primary)]">Transfer Settled</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{response.message}</p>
        </div>

        <dl className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-left text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-[var(--text-secondary)]">Amount Sent</dt>
            <dd className="tabular-nums font-bold text-[var(--text-primary)]">
              {formatCurrency(amount)}
            </dd>
          </div>
          {response.transactionId && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--text-secondary)]">Transaction ID</dt>
              <dd className="truncate font-mono text-xs text-[var(--text-primary)]">
                {response.transactionId}
              </dd>
            </div>
          )}
          {response.senderNewBalance !== null && (
            <div className="flex items-center justify-between">
              <dt className="text-[var(--text-secondary)]">Updated Balance</dt>
              <dd className="tabular-nums font-semibold text-[var(--accent-emerald)]">
                {formatCurrency(response.senderNewBalance)}
              </dd>
            </div>
          )}
        </dl>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link to="/transactions" className="flex-1">
            <Button variant="outline" fullWidth>
              View Transactions
            </Button>
          </Link>
          <Button type="button" fullWidth onClick={onReset} className="flex-1">
            Make Another Transfer
          </Button>
        </div>
      </div>
    );
  }

  if (outcome === 'UNKNOWN') {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-warning-soft)] text-[var(--status-warning)]">
          <Clock className="h-8 w-8" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-[var(--text-primary)]">
            Transfer status could not be confirmed.
          </h3>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            The connection was interrupted after submission. Check your transaction history before
            initiating a new transfer, or safely retry with the same idempotency key.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link to="/transactions" className="flex-1">
            <Button variant="outline" fullWidth>
              Check Transaction History
            </Button>
          </Link>
          {onRetrySameKey && (
            <Button type="button" fullWidth onClick={onRetrySameKey} className="flex-1">
              Retry Safely
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
        <AlertCircle className="h-8 w-8" aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-xl font-bold text-[var(--text-primary)]">Transfer Not Completed</h3>
        <p className="mt-1.5 text-sm text-[var(--status-danger)]">
          {errorMessage || 'The transfer could not be settled.'}
        </p>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Link to="/customer" className="flex-1">
          <Button variant="outline" fullWidth>
            Return to Dashboard
          </Button>
        </Link>
        <Button type="button" fullWidth onClick={onReset} className="flex-1">
          Edit Transfer
        </Button>
      </div>
    </div>
  );
}
