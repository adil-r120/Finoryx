import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { cn } from '@/utils/classNames';

interface ToastProps {
  open: boolean;
  variant?: 'success' | 'danger';
  message: string;
  onClose: () => void;
}

export function Toast({ open, variant = 'success', message, onClose }: ToastProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2">
      <AnimatePresence>
        {open && (
          <motion.div
            role="status"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'pointer-events-auto flex items-center gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-elevated)]'
            )}
          >
            {variant === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-positive)]" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--status-danger)]" aria-hidden="true" />
            )}
            <span className="text-sm font-medium text-[var(--text-primary)]">{message}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss notification"
              className="ml-2 rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
