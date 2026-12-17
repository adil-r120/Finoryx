import type { UserRole } from '@/types/auth';
import { MidasAiIcon } from './AssistantStatus';
import { SuggestedQuestions } from './SuggestedQuestions';

const ROLE_FALLBACK_SUGGESTIONS: Record<UserRole, string[]> = {
  CUSTOMER: [
    'Check my current balance.',
    "Summarize this month's activity.",
    'Show my recent transactions.',
    'Compare my outgoing transfers.',
    'Explain my risk alerts.',
  ],
  ADMIN: [
    'Show the platform financial overview.',
    "Summarize today's transactions.",
    'Show transaction rejection reasons.',
    'Summarize suspicious activity.',
    'Compare monthly transaction volume.',
  ],
  ANALYST: [
    'Show transaction trends.',
    'Compare customer activity segments.',
    'Summarize prediction coverage.',
    'Compare monthly financial performance.',
    'Show transaction success rates.',
  ],
};

interface AssistantWelcomeProps {
  role: UserRole;
  backendSuggestions?: string[];
  onSelectSuggestion: (question: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function AssistantWelcome({
  role,
  backendSuggestions,
  onSelectSuggestion,
  disabled = false,
  compact = false,
}: AssistantWelcomeProps) {
  const suggestions =
    backendSuggestions && backendSuggestions.length > 0
      ? backendSuggestions
      : ROLE_FALLBACK_SUGGESTIONS[role];

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-6 text-center">
      <MidasAiIcon className="h-6 w-6" />
      <h2 className="mt-3 text-lg font-bold tracking-tight text-[var(--text-primary)]">
        How can I help with your finances?
      </h2>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
        Ask about your balance, transactions, financial activity or risk alerts. Read-only answers
        based on authorized account data.
      </p>

      <div className="mt-5 w-full text-left">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Suggested questions
        </p>
        <SuggestedQuestions
          suggestions={suggestions}
          onSelect={onSelectSuggestion}
          disabled={disabled}
          compact={compact}
        />
      </div>
    </div>
  );
}
