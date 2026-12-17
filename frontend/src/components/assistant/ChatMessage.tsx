import { useState } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import type { ChatMessageDto } from '@/types/assistant';
import { formatChatTime } from '@/utils/formatChatTime';
import { MidasAiIcon } from './AssistantStatus';
import { ResponseSourceBadge } from './ResponseSourceBadge';

interface ChatMessageProps {
  message: ChatMessageDto;
  privacyHidden: boolean;
}

export function ChatMessage({ message, privacyHidden }: ChatMessageProps) {
  const [revealed, setRevealed] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied' | 'error'>('idle');

  const isUser = message.role === 'USER';
  const isMasked = privacyHidden && !revealed;

  const handleCopy = async () => {
    if (isMasked) {
      return;
    }
    try {
      if (!navigator.clipboard?.writeText) {
        setCopyFeedback('error');
        return;
      }
      await navigator.clipboard.writeText(message.content);
      setCopyFeedback('copied');
      window.setTimeout(() => setCopyFeedback('idle'), 2000);
    } catch {
      setCopyFeedback('error');
      window.setTimeout(() => setCopyFeedback('idle'), 2000);
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#0F172A] px-4 py-2.5 text-white shadow-sm dark:bg-[#059669]">
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
            {isMasked ? 'Message hidden while privacy mode is enabled.' : message.content}
          </p>
          <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] text-white/75">
            {privacyHidden && (
              <button
                type="button"
                onClick={() => setRevealed((prev) => !prev)}
                className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
              >
                {revealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {revealed ? 'Hide' : 'Reveal'}
              </button>
            )}
            <time dateTime={message.createdAt}>{formatChatTime(message.createdAt)}</time>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">
        <MidasAiIcon className="h-4 w-4" />
      </div>

      <div className="min-w-0 max-w-[90%] flex-1 rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-sm dark:bg-[var(--bg-elevated)]">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Finoryx AI</span>
            <ResponseSourceBadge responseMode={message.responseMode} />
          </div>
          <time
            dateTime={message.createdAt}
            className="text-[11px] text-[var(--text-secondary)]"
          >
            {formatChatTime(message.createdAt)}
          </time>
        </div>

        {isMasked ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-xs text-[var(--text-secondary)]">
            <p>Financial assistant response concealed while privacy mode is enabled.</p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-2 inline-flex items-center gap-1 font-semibold text-[#059669] hover:underline"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Reveal response
            </button>
          </div>
        ) : (
          <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--text-primary)]">
            {message.content}
          </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={isMasked}
              aria-label="Copy assistant response"
              title={isMasked ? 'Reveal response before copying' : 'Copy response'}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-app)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copyFeedback === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                  <span className="text-[#059669]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copyFeedback === 'error' ? 'Copy failed' : 'Copy'}</span>
                </>
              )}
            </button>

            {privacyHidden && revealed && (
              <button
                type="button"
                onClick={() => setRevealed(false)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-app)] hover:text-[var(--text-primary)]"
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Mask
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
