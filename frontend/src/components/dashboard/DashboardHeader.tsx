import type { ReactNode } from 'react';

interface DashboardHeaderProps {
  greeting: string;
  subtitle: string;
  actions?: ReactNode;
}

export function DashboardHeader({ greeting, subtitle, actions }: DashboardHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          {greeting}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap xl:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
