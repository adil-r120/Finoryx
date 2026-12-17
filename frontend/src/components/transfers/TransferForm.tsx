import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, IndianRupee, User, Wallet } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { createTransferSchema, type TransferFormValues } from '@/validation/transferSchema';

const QUICK_AMOUNTS = [100, 500, 1000, 5000] as const;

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
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues ?? { recipientId: '', amount: '' },
  });

  const watchedAmount = watch('amount');
  const parsedAmount = Number(watchedAmount);
  const showRemaining =
    availableBalance !== null &&
    watchedAmount.trim() !== '' &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    parsedAmount <= availableBalance;

  return (
    <form onSubmit={handleSubmit(onContinue)} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 sm:grid-cols-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            <Wallet className="h-3.5 w-3.5 text-[var(--accent-emerald)]" aria-hidden="true" />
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
          <p className="tabular-nums mt-1 text-base font-bold text-[var(--text-primary)]">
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

      <div className="space-y-2.5">
        <Input
          label="Amount (INR)"
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          leftIcon={<IndianRupee className="h-4 w-4" />}
          helperText={
            showRemaining
              ? `Remaining balance after transfer: ${formatCurrency(availableBalance - parsedAmount)}`
              : 'Up to 2 decimal places. Transfers settle atomically.'
          }
          error={errors.amount?.message}
          {...register('amount')}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Quick amount:</span>
          {QUICK_AMOUNTS.map((preset) => {
            const disabled = availableBalance !== null && preset > availableBalance;
            const active = parsedAmount === preset;
            return (
              <button
                key={preset}
                type="button"
                disabled={disabled}
                onClick={() => setValue('amount', String(preset), { shouldValidate: true })}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-emerald)]/40 hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-45'
                }`}
              >
                {formatCurrency(preset).replace('.00', '')}
              </button>
            );
          })}
        </div>
      </div>

      <Button type="submit" fullWidth size="lg">
        <span>Continue to Review</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
