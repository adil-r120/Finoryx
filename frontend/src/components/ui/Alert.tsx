import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/utils/classNames';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}

const styles: Record<AlertVariant, string> = {
  info: 'border-[var(--status-info)]/30 bg-[var(--status-info-soft)] text-[var(--status-info)]',
  success: 'border-[var(--status-positive)]/30 bg-[var(--status-positive-soft)] text-[var(--status-positive)]',
  warning: 'border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
  danger: 'border-[var(--status-danger)]/30 bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
};

const icons: Record<AlertVariant, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: AlertCircle,
};

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const Icon = icons[variant];

  return (
    <div
      role={variant === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-[10px] border px-4 py-3 text-sm',
        styles[variant],
        className
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-[var(--text-primary)]">{children}</div>
      </div>
    </div>
  );
}
