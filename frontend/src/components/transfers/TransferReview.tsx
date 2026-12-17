import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';

interface TransferReviewProps {
  sourceAccountId: number | null;
  recipientId: number;
  amount: number;
  availableBalance: number | null;
  isSubmitting: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

export function TransferReview({
  sourceAccountId,
  recipientId,
  amount,
  availableBalance,
  isSubmitting,
  onBack,
  onConfirm,
}: TransferReviewProps) {
  return (
    <div className="space-y-5">
      <Alert variant="info" title="Review transfer details">
        Verify the recipient account ID and INR amount before confirming settlement.
      </Alert>

      <dl className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-sm">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <dt className="text-[var(--text-secondary)]">From Account</dt>
          <dd className="font-mono font-semibold text-[var(--text-primary)]">
            {maskAccountReference(sourceAccountId)}
          </dd>
        </div>

        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <dt className="text-[var(--text-secondary)]">Recipient Account</dt>
          <dd className="font-mono font-semibold text-[var(--text-primary)]">
            {maskAccountReference(recipientId)} (ID #{recipientId})
          </dd>
        </div>

        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <dt className="text-[var(--text-secondary)]">Available Balance</dt>
          <dd className="tabular-nums font-medium text-[var(--text-primary)]">
            {availableBalance !== null ? formatCurrency(availableBalance) : 'N/A'}
          </dd>
        </div>

        <div className="flex items-center justify-between pt-1">
          <dt className="font-semibold text-[var(--text-primary)]">Transfer Amount</dt>
          <dd className="tabular-nums text-xl font-bold text-[var(--accent-emerald)]">
            {formatCurrency(amount)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          fullWidth
          disabled={isSubmitting}
          onClick={onBack}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
        <Button
          type="button"
          fullWidth
          isLoading={isSubmitting}
          disabled={isSubmitting}
          onClick={onConfirm}
          leftIcon={<ShieldCheck className="h-4 w-4" />}
        >
          Confirm Transfer
        </Button>
      </div>
    </div>
  );
}
