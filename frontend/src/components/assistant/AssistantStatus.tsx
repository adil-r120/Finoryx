import type { AssistantStatusDto } from '@/types/assistant';

export function MidasAiIcon({ className = 'h-7 w-7' }: { className?: string }) {
  const sizeClass =
    className === 'h-4 w-4' ? 'h-7 w-7' : className === 'h-6 w-6' ? 'h-10 w-10' : className;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 shadow-sm ${sizeClass}`}
    >
      <defs>
        <linearGradient id="finoryxBotBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#050A14" />
        </linearGradient>
        <radialGradient id="finoryxBotGlow" cx="24" cy="12" r="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="finoryxBotArc1" x1="9" y1="9.5" x2="23" y2="26.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="finoryxBotArc2" x1="15.5" y1="16.5" x2="25" y2="26.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D1FAE5" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>
      <rect
        x="0.5"
        y="0.5"
        width="35"
        height="35"
        rx="9.5"
        fill="url(#finoryxBotBg)"
        stroke="#34D399"
        strokeOpacity="0.28"
      />
      <rect width="36" height="36" rx="10" fill="url(#finoryxBotGlow)" />
      <path
        d="M9 26.5C9 15.8 14.5 9.5 23 9.5C23.5 9.5 23.7 10.1 23.4 10.5L21.3 13.7C16.2 13.8 13.6 18 13.6 26.5H9Z"
        fill="url(#finoryxBotArc1)"
      />
      <path
        d="M16 26.5C16 20.2 19.2 16.8 25.2 16.8C25.7 16.8 25.9 17.4 25.6 17.8L23.6 20.8C20.5 20.9 19.7 22.8 19.7 26.5H16Z"
        fill="url(#finoryxBotArc2)"
      />
      <circle cx="26.2" cy="11.6" r="3.8" fill="#34D399" fillOpacity="0.24" />
      <circle cx="26.2" cy="11.6" r="2.1" fill="#FFFFFF" />
    </svg>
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
