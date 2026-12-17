import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { formatRiskLevelLabel } from '@/utils/formatRiskScore';

const RISK_VARIANTS: Record<string, BadgeVariant> = {
  LOW: 'success',
  MEDIUM: 'warning',
  HIGH: 'danger',
  UNAVAILABLE: 'neutral',
};

export function RiskLevelBadge({ riskLevel }: { riskLevel: string }) {
  const variant = RISK_VARIANTS[riskLevel.toUpperCase()] ?? 'neutral';
  return <Badge variant={variant}>{formatRiskLevelLabel(riskLevel)}</Badge>;
}
