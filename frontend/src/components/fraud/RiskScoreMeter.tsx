import { formatRiskScore, normalizeRiskScoreTo100 } from '@/utils/formatRiskScore';

export function RiskScoreMeter({ riskScore }: { riskScore: number | null | undefined }) {
  const normalized = normalizeRiskScoreTo100(riskScore);

  const barColor =
    normalized === null
      ? 'bg-slate-400'
      : normalized >= 95
        ? 'bg-[#DC2626]'
        : normalized >= 50
          ? 'bg-[#D97706]'
          : 'bg-[#16A34A]';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--text-secondary)]">Model Risk Score</span>
        <span className="tabular-nums font-bold text-[var(--text-primary)]">
          {formatRiskScore(riskScore)}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${normalized !== null ? Math.min(Math.max(normalized, 0), 100) : 0}%` }}
        />
      </div>
    </div>
  );
}
