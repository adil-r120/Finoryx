import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { useAuth } from '@/hooks/useAuth';
import { useAssistant } from '@/hooks/useAssistant';
import { useAssistantStatus, useSuggestedQuestions } from '@/hooks/useAssistantStatus';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { AssistantHeader } from './AssistantHeader';
import { AssistantWelcome } from './AssistantWelcome';
import { ChatMessageList } from './ChatMessageList';
import { ChatComposer } from './ChatComposer';
import { SuggestedQuestions } from './SuggestedQuestions';

export function AssistantPanel() {
  const { user } = useAuth();
  const { hidden: privacyHidden } = usePrivacyMode();
  const {
    isOpen,
    messages,
    followUpSuggestions,
    draft,
    isSending,
    loadingPhase,
    error,
    closeAssistant,
    startNewConversation,
    sendMessage,
    stopWaiting,
    setDraft,
    clearError,
  } = useAssistant();

  const statusQuery = useAssistantStatus();
  const suggestionsQuery = useSuggestedQuestions();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAssistant();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeAssistant]);

  if (!user || !isOpen || pathname === '/assistant') {
    return null;
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'ASSISTANT');

  const handleExpand = () => {
    closeAssistant();
    navigate('/assistant');
  };

  return (
    <section
      role="dialog"
      aria-label="Finoryx AI Financial Assistant"
      aria-modal="false"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[var(--bg-app)] sm:inset-auto sm:bottom-4 sm:right-6 sm:h-[min(680px,calc(100vh-3rem))] sm:w-[min(460px,calc(100vw-3rem))] sm:rounded-2xl sm:border sm:border-[var(--border-subtle)] sm:shadow-2xl"
    >
      <AssistantHeader
        status={statusQuery.data}
        statusLoading={statusQuery.isLoading}
        statusError={statusQuery.isError}
        lastResponseMode={lastAssistant?.responseMode}
        onNewConversation={startNewConversation}
        onExpand={handleExpand}
        onClose={closeAssistant}
      />

      {messages.length === 0 ? (
        <div className="sidebar-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <AssistantWelcome
            role={user.role}
            backendSuggestions={suggestionsQuery.data?.suggestions}
            onSelectSuggestion={(q) => void sendMessage(q)}
            disabled={isSending}
            compact
          />
        </div>
      ) : (
        <ChatMessageList
          messages={messages}
          isSending={isSending}
          loadingPhase={loadingPhase}
          onStopWaiting={stopWaiting}
          privacyHidden={privacyHidden}
        />
      )}

      {error && (
        <div className="px-3.5 pb-2">
          <Alert variant="danger" title="Assistant notice">
            <div className="flex flex-col gap-1.5">
              <span>{error.message}</span>
              <button
                type="button"
                onClick={clearError}
                className="self-start text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </Alert>
        </div>
      )}

      {messages.length > 0 && followUpSuggestions.length > 0 && !isSending && (
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
          <SuggestedQuestions
            suggestions={followUpSuggestions.slice(0, 2)}
            onSelect={(q) => void sendMessage(q)}
            disabled={isSending}
            compact
          />
        </div>
      )}

      <ChatComposer
        value={draft}
        onChange={setDraft}
        onSend={() => void sendMessage()}
        disabled={isSending}
        autoFocus
      />
    </section>
  );
}
