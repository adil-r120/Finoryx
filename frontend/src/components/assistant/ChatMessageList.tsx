import { useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import type { ChatMessageDto } from '@/types/assistant';
import { ChatMessage } from './ChatMessage';
import { ChatLoadingIndicator } from './ChatLoadingIndicator';

interface ChatMessageListProps {
  messages: ChatMessageDto[];
  isSending: boolean;
  loadingPhase: string;
  onStopWaiting: () => void;
  privacyHidden: boolean;
}

export function ChatMessageList({
  messages,
  isSending,
  loadingPhase,
  onStopWaiting,
  privacyHidden,
}: ChatMessageListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setUserScrolledUp(distanceFromBottom > 64);
  };

  useEffect(() => {
    if (!userScrolledUp && bottomRef.current?.scrollIntoView) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, isSending, userScrolledUp]);

  const scrollToBottom = () => {
    setUserScrolledUp(false);
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  };

  const latestAssistant = [...messages].reverse().find((m) => m.role === 'ASSISTANT');

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="sidebar-scroll h-full space-y-4 overflow-y-auto px-4 py-4"
      >
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} privacyHidden={privacyHidden} />
        ))}

        {isSending && (
          <ChatLoadingIndicator loadingPhase={loadingPhase} onStopWaiting={onStopWaiting} />
        )}

        <div ref={bottomRef} />
      </div>

      {/* Screen reader announcement for completed assistant response */}
      <div className="sr-only" aria-live="polite">
        {!isSending && latestAssistant && !privacyHidden
          ? `Finoryx AI responded: ${latestAssistant.content.slice(0, 160)}`
          : ''}
      </div>

      {userScrolledUp && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
          className="absolute bottom-3 right-4 inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-md hover:bg-[var(--bg-elevated)]"
        >
          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          Latest
        </button>
      )}
    </div>
  );
}
