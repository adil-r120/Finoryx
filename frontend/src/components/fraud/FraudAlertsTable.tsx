import { Eye } from 'lucide-react';
import type { FraudPredictionDto } from '@/types/fraud';
import { formatDateTime } from '@/utils/formatDate';
import { formatRiskScore } from '@/utils/formatRiskScore';
import { RiskLevelBadge } from './RiskLevelBadge';
import { PredictionStatusBadge } from './PredictionStatusBadge';

interface FraudAlertsTableProps {
  predictions: FraudPredictionDto[];
  onSelect: (prediction: FraudPredictionDto) => void;
}

export function FraudAlertsTable({ predictions, onSelect }: FraudAlertsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <th className="pb-3 pr-4">Transaction Reference</th>
            <th className="pb-3 pr-4">Evaluated At</th>
            <th className="pb-3 pr-4">Model Score</th>
            <th className="pb-3 pr-4">Risk Level</th>
            <th className="pb-3 pr-4">Prediction Status</th>
            <th className="pb-3 text-right">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {predictions.map((p) => (
            <tr key={p.id} className="hover:bg-[var(--bg-elevated)]/50">
              <td className="py-3 pr-4 font-mono text-xs text-[var(--text-primary)]">
                {p.transactionId}
              </td>
              <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                {formatDateTime(p.createdAt)}
              </td>
              <td className="tabular-nums py-3 pr-4 text-xs font-semibold text-[var(--text-primary)]">
                {formatRiskScore(p.riskScore)}
              </td>
              <td className="py-3 pr-4">
                <RiskLevelBadge riskLevel={p.riskLevel} />
              </td>
              <td className="py-3 pr-4">
                <PredictionStatusBadge status={p.predictionStatus} />
              </td>
              <td className="py-3 text-right">
                <button
                  type="button"
                  onClick={() => onSelect(p)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
