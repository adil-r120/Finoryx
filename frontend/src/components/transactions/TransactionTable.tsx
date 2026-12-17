import { ArrowDownLeft, ArrowUpRight, Eye } from 'lucide-react';
import type { TransactionRecordDto } from '@/types/transaction';
import { formatCurrency, formatSignedCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import { TransactionStatusBadge } from './TransactionStatusBadge';

interface TransactionTableProps {
  transactions: TransactionRecordDto[];
  ownedAccountId: number | null;
  hidden: boolean;
  onSelect: (tx: TransactionRecordDto) => void;
}

export function TransactionTable({
  transactions,
  ownedAccountId,
  hidden,
  onSelect,
}: TransactionTableProps) {
  return (
    <>
      {/* Desktop & tablet table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <th className="pb-3 pr-4">Transaction</th>
              <th className="pb-3 pr-4">Date &amp; Time</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4 text-right">Incentive</th>
              <th className="pb-3 pr-4 text-right">Amount</th>
              <th className="pb-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {transactions.map((tx) => {
              const isCustomerScoped = ownedAccountId !== null;
              const isOutgoing = isCustomerScoped && tx.sender?.id === ownedAccountId;
              const direction = isOutgoing ? 'OUTGOING' : 'INCOMING';
              const counterparty = isOutgoing ? tx.recipient?.id : tx.sender?.id;

              return (
                <tr key={tx.transactionId} className="hover:bg-[var(--bg-elevated)]/50">
                  <td className="py-3.5 pr-4">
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
                          {isCustomerScoped
                            ? `${isOutgoing ? 'Sent to' : 'Received from'} ${maskAccountReference(counterparty)}`
                            : `${maskAccountReference(tx.sender?.id)} → ${maskAccountReference(tx.recipient?.id)}`}
                        </p>
                        <p className="truncate font-mono text-xs text-[var(--text-secondary)]">
                          {tx.transactionId}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-[var(--text-secondary)]">
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <TransactionStatusBadge status={tx.status} />
                  </td>
                  <td className="tabular-nums py-3.5 pr-4 text-right text-xs font-medium text-[var(--accent-emerald)]">
                    {formatCurrency(tx.incentive ?? 0, hidden)}
                  </td>
                  <td
                    className={`tabular-nums py-3.5 pr-4 text-right font-semibold ${
                      isCustomerScoped && !isOutgoing
                        ? 'text-[var(--status-positive)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {isCustomerScoped
                      ? formatSignedCurrency(tx.amount, direction, hidden)
                      : formatCurrency(tx.amount, hidden)}
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelect(tx)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Details</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {transactions.map((tx) => {
          const isCustomerScoped = ownedAccountId !== null;
          const isOutgoing = isCustomerScoped && tx.sender?.id === ownedAccountId;
          const direction = isOutgoing ? 'OUTGOING' : 'INCOMING';
          const counterparty = isOutgoing ? tx.recipient?.id : tx.sender?.id;

          return (
            <button
              key={tx.transactionId}
              type="button"
              onClick={() => onSelect(tx)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:bg-[var(--bg-elevated)]/60"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <TransactionStatusBadge status={tx.status} />
                  <span className="text-xs text-[var(--text-secondary)]">
                    {formatDateTime(tx.createdAt)}
                  </span>
                </div>
                <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                  {isCustomerScoped
                    ? `${isOutgoing ? 'To' : 'From'} ${maskAccountReference(counterparty)}`
                    : `${maskAccountReference(tx.sender?.id)} → ${maskAccountReference(tx.recipient?.id)}`}
                </p>
              </div>
              <span
                className={`tabular-nums shrink-0 text-sm font-bold ${
                  isCustomerScoped && !isOutgoing
                    ? 'text-[var(--status-positive)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {isCustomerScoped
                  ? formatSignedCurrency(tx.amount, direction, hidden)
                  : formatCurrency(tx.amount, hidden)}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
