import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import type { TransactionStatusType } from '@/types/transaction';

const STATUS_MAP: Record<TransactionStatusType, { label: string; variant: BadgeVariant }> = {
  SUCCESS: { label: 'Successful', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  FAILED: { label: 'Failed', variant: 'danger' },
  PENDING: { label: 'Pending', variant: 'warning' },
};

export function TransactionStatusBadge({ status }: { status: TransactionStatusType }) {
  const meta = STATUS_MAP[status] ?? { label: 'Pending', variant: 'neutral' as BadgeVariant };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
