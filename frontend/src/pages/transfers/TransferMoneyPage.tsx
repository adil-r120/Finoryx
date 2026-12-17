import { useEffect, useState } from 'react';
import axios from 'axios';
import { Check } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { TransferForm } from '@/components/transfers/TransferForm';
import { TransferReview } from '@/components/transfers/TransferReview';
import {
  TransferResult,
  type TransferOutcomeKind,
} from '@/components/transfers/TransferResult';
import { useAuth } from '@/hooks/useAuth';
import { useOptionalAssistant } from '@/hooks/useAssistant';
import { useAccountBalance } from '@/hooks/useAccountBalance';
import { useTransferMoney } from '@/hooks/useTransferMoney';
import { getErrorMessage } from '@/utils/getErrorMessage';
import type { TransferFormValues } from '@/validation/transferSchema';
import type { TransferResponseDto } from '@/types/transaction';

type TransferStep = 'ENTER' | 'REVIEW' | 'RESULT';

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function TransferMoneyPage() {
  const { user } = useAuth();
  const assistant = useOptionalAssistant();
  const balanceQuery = useAccountBalance();
  const transferMutation = useTransferMoney();

  const [step, setStep] = useState<TransferStep>('ENTER');
  const [draft, setDraft] = useState<TransferFormValues | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [outcome, setOutcome] = useState<TransferOutcomeKind>('FAILED');
  const [resultResponse, setResultResponse] = useState<TransferResponseDto | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    assistant?.setHideLauncher(step === 'REVIEW');
    return () => {
      assistant?.setHideLauncher(false);
    };
  }, [assistant, step]);

  if (!user) return null;

  const availableBalance = balanceQuery.data?.amount ?? null;

  const handleContinue = (values: TransferFormValues) => {
    const changed =
      !draft || draft.recipientId !== values.recipientId || draft.amount !== values.amount;
    if (changed || !idempotencyKey) {
      setIdempotencyKey(generateIdempotencyKey());
    }
    setDraft(values);
    setStep('REVIEW');
  };

  const executeTransfer = async () => {
    if (!draft || transferMutation.isPending) return;
    const key = idempotencyKey || generateIdempotencyKey();
    setIdempotencyKey(key);

    try {
      const resp = await transferMutation.mutateAsync({
        payload: {
          recipientId: Number(draft.recipientId),
          amount: Number(draft.amount),
        },
        idempotencyKey: key,
      });

      if (resp.success) {
        setOutcome('SUCCESS');
        setResultResponse(resp);
        setErrorMessage(null);
      } else {
        setOutcome('FAILED');
        setResultResponse(resp);
        setErrorMessage(resp.message || 'Transfer was rejected.');
      }
      setStep('RESULT');
    } catch (error) {
      if (axios.isAxiosError(error) && !error.response) {
        setOutcome('UNKNOWN');
        setErrorMessage('Transfer status could not be confirmed.');
      } else {
        setOutcome('FAILED');
        setErrorMessage(getErrorMessage(error, 'Transfer could not be completed.'));
      }
      setStep('RESULT');
    }
  };

  const handleReset = () => {
    setDraft(null);
    setIdempotencyKey('');
    setResultResponse(undefined);
    setErrorMessage(null);
    setStep('ENTER');
  };

  return (
    <DashboardLayout title="Transfer Money" breadcrumb="Account Transfers">
      <PageHeader
        title="Transfer Money"
        description="Send INR securely between MidasCore accounts with atomic settlement and idempotency protection."
      />

      <div className="mx-auto max-w-xl">
        <nav aria-label="Transfer progress" className="mb-6">
          <ol className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'ENTER', num: 1, label: 'Enter Details' },
                { key: 'REVIEW', num: 2, label: 'Review Transfer' },
                { key: 'RESULT', num: 3, label: 'Confirmation' },
              ] as const
            ).map((item, idx) => {
              const currentIdx = step === 'ENTER' ? 0 : step === 'REVIEW' ? 1 : 2;
              const isCompleted = idx < currentIdx;
              const isActive = idx === currentIdx;
              return (
                <li
                  key={item.key}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                      : isCompleted
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isActive
                        ? 'bg-[var(--accent-emerald)] text-white'
                        : isCompleted
                          ? 'bg-[var(--status-positive-soft)] text-[var(--status-positive)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {isCompleted ? <Check className="h-3 w-3" aria-hidden="true" /> : item.num}
                  </span>
                  <span className="truncate">{item.label}</span>
                </li>
              );
            })}
          </ol>
        </nav>

        <Card>
          {step === 'ENTER' && (
            <TransferForm
              ownedAccountId={user.financialAccountId}
              availableBalance={availableBalance}
              initialValues={draft ?? undefined}
              onContinue={handleContinue}
            />
          )}

          {step === 'REVIEW' && draft && (
            <TransferReview
              sourceAccountId={user.financialAccountId}
              recipientId={Number(draft.recipientId)}
              amount={Number(draft.amount)}
              availableBalance={availableBalance}
              isSubmitting={transferMutation.isPending}
              onBack={() => setStep('ENTER')}
              onConfirm={() => void executeTransfer()}
            />
          )}

          {step === 'RESULT' && draft && (
            <TransferResult
              outcome={outcome}
              amount={Number(draft.amount)}
              response={resultResponse}
              errorMessage={errorMessage}
              onRetrySameKey={outcome === 'UNKNOWN' ? () => void executeTransfer() : undefined}
              onReset={handleReset}
            />
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
