import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, IndianRupee, User } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { createTransferSchema, type TransferFormValues } from '@/validation/transferSchema';

interface TransferFormProps {
  ownedAccountId: number | null;
  availableBalance: number | null;
  initialValues?: TransferFormValues;
  onContinue: (values: TransferFormValues) => void;
}

export function TransferForm({
  ownedAccountId,
  availableBalance,
  initialValues,
  onContinue,
}: TransferFormProps) {
  const schema = useMemo(
    () => createTransferSchema(ownedAccountId, availableBalance),
    [ownedAccountId, availableBalance]
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues ?? { recipientId: '', amount: '' },
  });

  return (
    <form onSubmit={handleSubmit(onContinue)} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Source Account
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-[var(--text-primary)]">
            {maskAccountReference(ownedAccountId)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            Available Balance
          </p>
          <p className="tabular-nums mt-1 text-sm font-bold text-[var(--text-primary)]">
            {availableBalance !== null ? formatCurrency(availableBalance) : 'Loading...'}
          </p>
        </div>
      </div>

      <Input
        label="Recipient Account ID"
        type="text"
        inputMode="numeric"
        placeholder="Enter recipient account ID (e.g. 2)"
        leftIcon={<User className="h-4 w-4" />}
        error={errors.recipientId?.message}
        {...register('recipientId')}
      />

      <Input
        label="Amount (INR)"
        type="text"
        inputMode="decimal"
        placeholder="0.00"
        leftIcon={<IndianRupee className="h-4 w-4" />}
        helperText="Up to 2 decimal places. Transfers settle atomically."
        error={errors.amount?.message}
        {...register('amount')}
      />

      <Button type="submit" fullWidth size="lg">
        <span>Continue to Review</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
