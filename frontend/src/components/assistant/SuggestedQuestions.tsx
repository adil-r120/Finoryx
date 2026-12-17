import { ArrowUpRight } from 'lucide-react';

interface SuggestedQuestionsProps {
  suggestions: string[];
  onSelect: (question: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function SuggestedQuestions({
  suggestions,
  onSelect,
  disabled = false,
  compact = false,
}: SuggestedQuestionsProps) {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div
      className={
        compact
          ? 'flex flex-wrap items-center gap-1.5'
          : 'grid grid-cols-1 gap-2 sm:grid-cols-2'
      }
    >
      {suggestions.map((question) => (
        <button
          key={question}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(question)}
          className={
            compact
              ? 'inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-left text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[#059669]/50 hover:bg-[var(--bg-elevated)] disabled:cursor-not-allowed disabled:opacity-50'
              : 'group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[#059669]/50 hover:bg-[var(--bg-elevated)] disabled:cursor-not-allowed disabled:opacity-50'
          }
        >
          <span className={compact ? 'max-w-[200px] truncate' : 'line-clamp-2'}>{question}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
