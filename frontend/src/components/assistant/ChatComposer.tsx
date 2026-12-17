import { useEffect, useRef, type KeyboardEvent } from 'react';
import { SendHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const MAX_LENGTH = 1000;

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  disabled = false,
  autoFocus = false,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [value]);

  useEffect(() => {
    if (autoFocus) {
      textareaRef.current?.focus();
    }
  }, [autoFocus]);

  const trimmedLength = value.trim().length;
  const isOverLimit = value.length > MAX_LENGTH;
  const canSend = !disabled && trimmedLength > 0 && !isOverLimit;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) {
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3">
      <div className="flex items-end gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/20">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your financial activity..."
          aria-label="Message Finoryx AI"
          maxLength={MAX_LENGTH + 50}
          className="max-h-[140px] min-h-[24px] flex-1 resize-none bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
        <Button
          type="button"
          size="sm"
          disabled={!canSend}
          onClick={onSend}
          aria-label="Send message"
          className="h-8 w-8 shrink-0 rounded-lg p-0"
        >
          <SendHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
        <span>Never share passwords, PINs or verification codes.</span>
        {(value.length >= 800 || isOverLimit) && (
          <span className={isOverLimit ? 'font-semibold text-[var(--status-danger)]' : ''}>
            {value.length} / {MAX_LENGTH}
          </span>
        )}
      </div>
    </div>
  );
}
