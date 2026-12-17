import type { ReactNode } from 'react';

interface DashboardHeaderProps {
  greeting: string;
  subtitle: string;
  actions?: ReactNode;
}

export function DashboardHeader({ greeting, subtitle, actions }: DashboardHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h2 className="truncate text-[26px] font-bold tracking-tight text-[var(--text-primary)] sm:text-[30px]">
          {greeting}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
