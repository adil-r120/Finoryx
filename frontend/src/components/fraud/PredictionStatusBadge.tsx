import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { formatPredictionStatusLabel } from '@/utils/formatRiskScore';

const PRED_VARIANTS: Record<string, BadgeVariant> = {
  COMPLETED: 'success',
  UNAVAILABLE: 'neutral',
  NOT_EVALUATED: 'warning',
};

export function PredictionStatusBadge({ status }: { status: string }) {
  const variant = PRED_VARIANTS[status.toUpperCase()] ?? 'neutral';
  return <Badge variant={variant}>{formatPredictionStatusLabel(status)}</Badge>;
}
