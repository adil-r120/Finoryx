import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { formatSegmentLabel } from '@/utils/formatRiskScore';

const SEGMENT_VARIANTS: Record<string, BadgeVariant> = {
  HIGH_ACTIVITY: 'success',
  MODERATE_ACTIVITY: 'info',
  LOW_ACTIVITY: 'warning',
  INACTIVE: 'neutral',
  INSUFFICIENT_DATA: 'neutral',
};

export function CustomerSegmentBadge({ segment }: { segment: string }) {
  const variant = SEGMENT_VARIANTS[segment.toUpperCase()] ?? 'neutral';
  return <Badge variant={variant}>{formatSegmentLabel(segment)}</Badge>;
}
