import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { getConversationGroup, type ConversationGroupLabel } from '@/utils/formatChatTime';
import type { ConversationDto } from '@/types/assistant';
import { ConversationItem } from './ConversationItem';

const GROUP_ORDER: ConversationGroupLabel[] = ['Today', 'Yesterday', 'Previous 7 days', 'Older'];

interface ConversationHistoryProps {
  conversations: ConversationDto[];
  activeConversationId: string | null;
  isLoading: boolean;
  isError: boolean;
  hasMore: boolean;
  privacyHidden: boolean;
  onNewConversation: () => void;
  onSelectConversation: (conversation: ConversationDto) => void;
  onRequestDelete: (conversation: ConversationDto) => void;
  onLoadMore: () => void;
}

export function ConversationHistory({
  conversations,
  activeConversationId,
  isLoading,
  isError,
  hasMore,
  privacyHidden,
  onNewConversation,
  onSelectConversation,
  onRequestDelete,
  onLoadMore,
}: ConversationHistoryProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || privacyHidden) return conversations;
    return conversations.filter((c) => (c.title || '').toLowerCase().includes(q));
  }, [conversations, search, privacyHidden]);

  const grouped = useMemo(() => {
    const map = new Map<ConversationGroupLabel, ConversationDto[]>();
    for (const label of GROUP_ORDER) {
      map.set(label, []);
    }
    for (const c of filtered) {
      const label = getConversationGroup(c.updatedAt);
      map.get(label)?.push(c);
    }
    return GROUP_ORDER.map((label) => ({ label, items: map.get(label) ?? [] })).filter(
      (g) => g.items.length > 0
    );
  }, [filtered]);

  return (
    <aside aria-label="Conversation history" className="flex h-full flex-col">
      <div className="space-y-2.5 border-b border-[var(--border-subtle)] p-3">
        <Button type="button" size="sm" fullWidth onClick={onNewConversation}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New conversation
        </Button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={privacyHidden ? 'Search disabled in privacy mode' : 'Search history...'}
            disabled={privacyHidden}
            aria-label="Search conversations"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#059669] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-2.5">
        {isLoading ? (
          <div className="space-y-2 p-1">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ) : isError ? (
          <p className="px-2 py-4 text-xs text-[var(--status-danger)]">
            Unable to load conversation history.
          </p>
        ) : grouped.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-[var(--text-secondary)]">
            {search ? 'No matching conversations.' : 'No saved conversations yet.'}
          </p>
        ) : (
          grouped.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {group.label}
              </p>
              {group.items.map((conv) => (
                <ConversationItem
                  key={conv.conversationId}
                  conversation={conv}
                  active={conv.conversationId === activeConversationId}
                  privacyHidden={privacyHidden}
                  onSelect={() => onSelectConversation(conv)}
                  onDelete={() => onRequestDelete(conv)}
                />
              ))}
            </div>
          ))
        )}

        {hasMore && !isLoading && (
          <Button type="button" variant="ghost" size="sm" fullWidth onClick={onLoadMore}>
            Load more
          </Button>
        )}
      </div>
    </aside>
  );
}
