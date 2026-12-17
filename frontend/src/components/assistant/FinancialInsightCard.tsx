import { formatCurrency } from '@/utils/formatCurrency';

export interface FinancialInsightRow {
  label: string;
  amount: number;
}

interface FinancialInsightCardProps {
  title: string;
  rows: FinancialInsightRow[];
  hidden?: boolean;
}

export function FinancialInsightCard({ title, rows, hidden = false }: FinancialInsightCardProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
        {title}
      </p>
      <dl className="mt-2 space-y-1.5 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <dt className="text-[var(--text-secondary)]">{row.label}</dt>
            <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
              {formatCurrency(row.amount, hidden)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
