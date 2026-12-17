import { MessageSquare, Trash2 } from 'lucide-react';
import { formatConversationDate } from '@/utils/formatChatTime';
import type { ConversationDto } from '@/types/assistant';

interface ConversationItemProps {
  conversation: ConversationDto;
  active: boolean;
  privacyHidden: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

export function ConversationItem({
  conversation,
  active,
  privacyHidden,
  onSelect,
  onDelete,
}: ConversationItemProps) {
  const displayTitle = privacyHidden
    ? 'Private financial conversation'
    : conversation.title || 'Financial conversation';

  return (
    <div
      className={`group flex items-center gap-1.5 rounded-xl px-2.5 py-2 transition-colors ${
        active
          ? 'bg-[#059669]/12 text-[#059669] dark:bg-[#059669]/20'
          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-start gap-2 text-left"
      >
        <MessageSquare
          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
            active ? 'text-[#059669]' : 'text-[var(--text-secondary)]'
          }`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold">{displayTitle}</p>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            {formatConversationDate(conversation.updatedAt)}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label={`Delete conversation ${displayTitle}`}
        title="Delete conversation"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] opacity-80 transition-opacity hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
