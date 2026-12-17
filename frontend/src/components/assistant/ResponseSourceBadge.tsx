import { Badge } from '@/components/ui/Badge';

interface ResponseSourceBadgeProps {
  responseMode?: string | null;
}

export function ResponseSourceBadge({ responseMode }: ResponseSourceBadgeProps) {
  if (!responseMode) {
    return null;
  }

  switch (responseMode) {
    case 'AI_ASSISTED':
      return <Badge variant="success">AI-assisted</Badge>;
    case 'LOCAL_DATA':
      return <Badge variant="info">Account data</Badge>;
    case 'FALLBACK':
      return (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <Badge variant="warning">Local summary</Badge>
          <span className="text-[11px] text-[var(--text-secondary)]">
            AI explanations are temporarily unavailable.
          </span>
        </span>
      );
    case 'NO_DATA':
      return <Badge variant="neutral">No activity data</Badge>;
    case 'UNSUPPORTED':
      return <Badge variant="neutral">Unsupported</Badge>;
    case 'CLARIFICATION':
      return <Badge variant="info">Clarification</Badge>;
    default:
      return <Badge variant="neutral">{responseMode}</Badge>;
  }
}
