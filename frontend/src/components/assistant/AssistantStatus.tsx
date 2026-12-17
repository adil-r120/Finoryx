import { Sparkles } from 'lucide-react';
import type { AssistantStatusDto } from '@/types/assistant';

export function MidasAiIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <span className="relative inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#0F172A] to-[#059669] p-1.5 text-white shadow-sm">
      <Sparkles className={className} aria-hidden="true" />
    </span>
  );
}

interface AssistantStatusProps {
  status?: AssistantStatusDto;
  isLoading?: boolean;
  isError?: boolean;
  lastResponseMode?: string | null;
}

export function AssistantStatus({
  status,
  isLoading,
  isError,
  lastResponseMode,
}: AssistantStatusProps) {
  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
        <span className="h-2 w-2 rounded-full bg-[var(--text-secondary)]/50" aria-hidden="true" />
        Checking assistant...
      </span>
    );
  }

  if (isError || !status) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--status-warning)]">
        <span className="h-2 w-2 rounded-full bg-[var(--status-warning)]" aria-hidden="true" />
        Status unavailable
      </span>
    );
  }

  if (lastResponseMode === 'FALLBACK') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--status-warning)]">
        <span className="h-2 w-2 rounded-full bg-[var(--status-warning)]" aria-hidden="true" />
        Local summary (AI temporarily unavailable)
      </span>
    );
  }

  if (status.geminiEnabled) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
        <span className="h-2 w-2 rounded-full bg-[#059669]" aria-hidden="true" />
        Assistant available • AI configured
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
      <span className="h-2 w-2 rounded-full bg-[#0284C7]" aria-hidden="true" />
      Local responses available
    </span>
  );
}
