import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ShieldAlert, X } from 'lucide-react';
import type { FraudPredictionDto } from '@/types/fraud';
import { formatDateTime } from '@/utils/formatDate';
import { RiskLevelBadge } from './RiskLevelBadge';
import { PredictionStatusBadge } from './PredictionStatusBadge';
import { RiskScoreMeter } from './RiskScoreMeter';

interface FraudDetailsDrawerProps {
  prediction: FraudPredictionDto | null;
  onClose: () => void;
}

export function FraudDetailsDrawer({ prediction, onClose }: FraudDetailsDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!prediction) return;
    closeRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [prediction, onClose]);

  return (
    <AnimatePresence>
      {prediction && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Risk prediction details"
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
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 text-[var(--accent-emerald)]" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    ML Risk Details
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">ML monitoring (read-only)</p>
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close risk details"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
                <RiskScoreMeter riskScore={prediction.riskScore} />
                <div className="mt-3 flex items-center justify-between">
                  <RiskLevelBadge riskLevel={prediction.riskLevel} />
                  <PredictionStatusBadge status={prediction.predictionStatus} />
                </div>
              </div>

              <dl className="space-y-3 border-t border-[var(--border-subtle)] pt-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-[var(--text-secondary)]">Transaction Reference</dt>
                  <dd className="max-w-[210px] break-all text-right font-mono text-xs text-[var(--text-primary)]">
                    {prediction.transactionId}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--text-secondary)]">Model Version</dt>
                  <dd className="font-mono text-xs text-[var(--text-primary)]">
                    {prediction.modelVersion ?? '1.1.0'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--text-secondary)]">Monitoring Flag</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {prediction.suspicious ? 'Flagged for Review' : 'Not Flagged'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[var(--text-secondary)]">Evaluated At</dt>
                  <dd className="text-[var(--text-primary)]">{formatDateTime(prediction.createdAt)}</dd>
                </div>
              </dl>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">Interpretation Notice</p>
                <p className="mt-1">
                  Risk scores are generated by a machine learning model and require review. A
                  flagged score is an uncalibrated model score based on learned transaction patterns
                  and does not confirm fraudulent activity.
                </p>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
