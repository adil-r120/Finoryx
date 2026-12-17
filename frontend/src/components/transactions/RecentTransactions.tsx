import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Eye } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';
import type { TransactionRecordDto } from '@/types/transaction';
import { formatSignedCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import { TransactionStatusBadge } from './TransactionStatusBadge';

interface RecentTransactionsProps {
  transactions: TransactionRecordDto[];
  ownedAccountId: number | null;
  isLoading: boolean;
  isError: boolean;
  hidden: boolean;
  onSelect: (tx: TransactionRecordDto) => void;
  onRetry: () => void;
}

export function RecentTransactions({
  transactions,
  ownedAccountId,
  isLoading,
  isError,
  hidden,
  onSelect,
  onRetry,
}: RecentTransactionsProps) {
  const latest = transactions.slice(0, 6);

  return (
    <Card
      title="Recent Transactions"
      description="Latest account activity"
      actions={
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-emerald)] hover:underline"
        >
          <span>View All Transactions</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : isError ? (
        <Alert variant="danger" title="Unable to load recent transactions">
          <div className="mt-2">
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </Alert>
      ) : latest.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-10 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">No transactions yet</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Your recent transfers will appear here.
          </p>
          <Link to="/transfer" className="mt-4">
            <Button size="sm">Transfer Money</Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="pb-3 pr-4">Transaction</th>
                <th className="pb-3 pr-4">Date &amp; Time</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4 text-right">Amount</th>
                <th className="pb-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {latest.map((tx) => {
                const isOutgoing = ownedAccountId !== null && tx.sender?.id === ownedAccountId;
                const direction = isOutgoing ? 'OUTGOING' : 'INCOMING';
                const counterpartyId = isOutgoing ? tx.recipient?.id : tx.sender?.id;

                return (
                  <tr key={tx.transactionId} className="hover:bg-[var(--bg-elevated)]/50">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={
                            isOutgoing
                              ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-info-soft)] text-[var(--status-info)]'
                              : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-positive-soft)] text-[var(--status-positive)]'
                          }
                        >
                          {isOutgoing ? (
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--text-primary)]">
                            {isOutgoing ? 'Sent to ' : 'Received from '}
                            <span className="font-mono text-xs">{maskAccountReference(counterpartyId)}</span>
                          </p>
                          <p className="truncate font-mono text-[11px] text-[var(--text-secondary)]">
                            {tx.transactionId.slice(0, 12)}...
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="py-3 pr-4">
                      <TransactionStatusBadge status={tx.status} />
                    </td>
                    <td
                      className={`tabular-nums py-3 pr-4 text-right font-semibold ${
                        isOutgoing ? 'text-[var(--text-primary)]' : 'text-[var(--status-positive)]'
                      }`}
                    >
                      {formatSignedCurrency(tx.amount, direction, hidden)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelect(tx)}
                        aria-label={`View details for transaction ${tx.transactionId}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
