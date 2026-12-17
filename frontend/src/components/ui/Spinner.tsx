import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/classNames';

interface SpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizes = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function Spinner({ label = 'Loading', size = 'md', className }: SpinnerProps) {
  return (
    <div role="status" aria-live="polite" className={cn('inline-flex items-center gap-2', className)}>
      <Loader2 className={cn('animate-spin text-[var(--accent-emerald)]', sizes[size])} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
