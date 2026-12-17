import { Maximize2, Plus, X } from 'lucide-react';
import type { AssistantStatusDto } from '@/types/assistant';
import { AssistantStatus, MidasAiIcon } from './AssistantStatus';

interface AssistantHeaderProps {
  status?: AssistantStatusDto;
  statusLoading?: boolean;
  statusError?: boolean;
  lastResponseMode?: string | null;
  onNewConversation: () => void;
  onExpand?: () => void;
  onClose?: () => void;
  showExpand?: boolean;
  showClose?: boolean;
}

export function AssistantHeader({
  status,
  statusLoading,
  statusError,
  lastResponseMode,
  onNewConversation,
  onExpand,
  onClose,
  showExpand = true,
  showClose = true,
}: AssistantHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <MidasAiIcon className="h-4 w-4" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">Finoryx AI</h2>
          </div>
          <AssistantStatus
            status={status}
            isLoading={statusLoading}
            isError={statusError}
            lastResponseMode={lastResponseMode}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onNewConversation}
          aria-label="New conversation"
          title="New conversation"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>

        {showExpand && onExpand && (
          <button
            type="button"
            onClick={onExpand}
            aria-label="Open full-screen assistant"
            title="Expand to full screen"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {showClose && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            title="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
