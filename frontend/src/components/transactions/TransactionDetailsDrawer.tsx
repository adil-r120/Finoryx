import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, X } from 'lucide-react';
import type { TransactionRecordDto } from '@/types/transaction';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import { TransactionStatusBadge } from './TransactionStatusBadge';

interface TransactionDetailsDrawerProps {
  transaction: TransactionRecordDto | null;
  ownedAccountId: number | null;
  hidden: boolean;
  onClose: () => void;
}

export function TransactionDetailsDrawer({
  transaction,
  ownedAccountId,
  hidden,
  onClose,
}: TransactionDetailsDrawerProps) {
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!transaction) return;
    setCopied(false);
    closeRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [transaction, onClose]);

  const handleCopyId = async () => {
    if (!transaction) return;
    try {
      await navigator.clipboard.writeText(transaction.transactionId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const direction =
    transaction && ownedAccountId !== null
      ? transaction.sender?.id === ownedAccountId
        ? 'Outgoing Transfer'
        : 'Incoming Transfer'
      : 'Account Transfer';

  return (
    <AnimatePresence>
      {transaction && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Transaction details"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={prefersReducedMotion ? { opacity: 1 } : { x: '100%' }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Transaction Details
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">{direction}</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close transaction details"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Amount
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                    {formatCurrency(transaction.amount, hidden)}
                  </p>
                  <TransactionStatusBadge status={transaction.status} />
                </div>
              </div>

              <dl className="space-y-3.5 text-sm">
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <dt className="text-[var(--text-secondary)]">Transaction ID</dt>
                  <dd className="flex items-center gap-2 text-right font-mono text-xs text-[var(--text-primary)]">
                    <span className="max-w-[190px] break-all">{transaction.transactionId}</span>
                    <button
                      type="button"
                      onClick={handleCopyId}
                      aria-label="Copy transaction ID"
                      className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-[var(--status-positive)]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <dt className="text-[var(--text-secondary)]">Sender Reference</dt>
                  <dd className="font-mono text-xs text-[var(--text-primary)]">
                    {maskAccountReference(transaction.sender?.id)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <dt className="text-[var(--text-secondary)]">Recipient Reference</dt>
                  <dd className="font-mono text-xs text-[var(--text-primary)]">
                    {maskAccountReference(transaction.recipient?.id)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <dt className="text-[var(--text-secondary)]">Incentive</dt>
                  <dd className="tabular-nums font-medium text-[var(--accent-emerald)]">
                    {formatCurrency(transaction.incentive ?? 0, hidden)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <dt className="text-[var(--text-secondary)]">Created</dt>
                  <dd className="text-[var(--text-primary)]">{formatDateTime(transaction.createdAt)}</dd>
                </div>

                {transaction.completedAt && (
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                    <dt className="text-[var(--text-secondary)]">Completed</dt>
                    <dd className="text-[var(--text-primary)]">{formatDateTime(transaction.completedAt)}</dd>
                  </div>
                )}

                {transaction.failureReason && (
                  <div className="rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-soft)] p-3">
                    <dt className="text-xs font-semibold text-[var(--status-danger)]">Status Reason</dt>
                    <dd className="mt-1 text-xs text-[var(--text-primary)]">{transaction.failureReason}</dd>
                  </div>
                )}
              </dl>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
