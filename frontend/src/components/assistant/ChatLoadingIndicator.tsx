import { Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { MidasAiIcon } from './AssistantStatus';

interface ChatLoadingIndicatorProps {
  loadingPhase: string;
  onStopWaiting: () => void;
}

export function ChatLoadingIndicator({
  loadingPhase,
  onStopWaiting,
}: ChatLoadingIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-sm"
    >
      <MidasAiIcon className="h-4 w-4" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[var(--text-primary)]">{loadingPhase}</span>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669]" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669] [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#059669] [animation-delay:300ms]" />
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-[var(--text-secondary)]">
            Cancelling here stops waiting in the browser; backend processing may still finish.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onStopWaiting}
            className="h-7 px-2.5 text-xs"
          >
            <Square className="h-3 w-3" aria-hidden="true" />
            Stop waiting
          </Button>
        </div>
      </div>
    </div>
  );
}
