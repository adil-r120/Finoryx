import { useEffect, useState } from 'react';
import { History, PanelLeftClose, PanelLeftOpen, Plus, X } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useAssistant } from '@/hooks/useAssistant';
import { useAssistantStatus, useSuggestedQuestions } from '@/hooks/useAssistantStatus';
import { useConversations, useDeleteConversation } from '@/hooks/useConversations';
import { useConversationMessages } from '@/hooks/useConversationMessages';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { AssistantStatus, MidasAiIcon } from '@/components/assistant/AssistantStatus';
import { AssistantWelcome } from '@/components/assistant/AssistantWelcome';
import { ChatMessageList } from '@/components/assistant/ChatMessageList';
import { ChatComposer } from '@/components/assistant/ChatComposer';
import { SuggestedQuestions } from '@/components/assistant/SuggestedQuestions';
import { ConversationHistory } from '@/components/assistant/ConversationHistory';
import { DeleteConversationDialog } from '@/components/assistant/DeleteConversationDialog';
import type { ConversationDto } from '@/types/assistant';

export function AssistantPage() {
  const { user } = useAuth();
  const { hidden: privacyHidden } = usePrivacyMode();
  const {
    activeConversationId,
    activeTitle,
    messages,
    followUpSuggestions,
    draft,
    isSending,
    loadingPhase,
    error,
    startNewConversation,
    loadConversationIntoState,
    sendMessage,
    stopWaiting,
    setDraft,
    clearError,
    handleConversationDeleted,
  } = useAssistant();

  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const [pendingLoadId, setPendingLoadId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ConversationDto | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const statusQuery = useAssistantStatus();
  const suggestionsQuery = useSuggestedQuestions();
  const conversationsQuery = useConversations(0, pageSize);
  const selectedConversationQuery = useConversationMessages(pendingLoadId);
  const deleteMutation = useDeleteConversation();

  useEffect(() => {
    if (selectedConversationQuery.data && pendingLoadId) {
      loadConversationIntoState(
        selectedConversationQuery.data.conversationId,
        selectedConversationQuery.data.title,
        selectedConversationQuery.data.messages
      );
      setPendingLoadId(null);
    }
  }, [selectedConversationQuery.data, pendingLoadId, loadConversationIntoState]);

  if (!user) {
    return null;
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'ASSISTANT');
  const conversations = conversationsQuery.data?.content ?? [];
  const hasMore = Boolean(
    conversationsQuery.data && conversationsQuery.data.number + 1 < conversationsQuery.data.totalPages
  );

  const handleSelectConversation = (conv: ConversationDto) => {
    setStatusNotice(null);
    setMobileHistoryOpen(false);
    if (conv.messages && conv.messages.length > 0) {
      loadConversationIntoState(conv.conversationId, conv.title, conv.messages);
    } else {
      setPendingLoadId(conv.conversationId);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.conversationId);
      handleConversationDeleted(deleteTarget.conversationId);
      setDeleteTarget(null);
      setStatusNotice('Conversation deleted.');
    } catch {
      setStatusNotice('Unable to delete conversation. It may have already been removed.');
      setDeleteTarget(null);
    }
  };

  const displayTitle = privacyHidden
    ? 'Financial Conversation'
    : activeTitle || 'New Conversation';

  return (
    <DashboardLayout title="Finoryx AI" breadcrumb="Financial Assistant">
      <div className="flex h-[calc(100vh-9.5rem)] min-h-[520px] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
        {/* Desktop collapsible conversation history */}
        {!historyCollapsed && (
          <div className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block">
            <ConversationHistory
              conversations={conversations}
              activeConversationId={activeConversationId}
              isLoading={conversationsQuery.isLoading}
              isError={conversationsQuery.isError}
              hasMore={hasMore}
              privacyHidden={privacyHidden}
              onNewConversation={() => {
                setStatusNotice(null);
                startNewConversation();
              }}
              onSelectConversation={handleSelectConversation}
              onRequestDelete={setDeleteTarget}
              onLoadMore={() => setPageSize((s) => s + 20)}
            />
          </div>
        )}

        {/* Mobile/Tablet History Drawer */}
        {mobileHistoryOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileHistoryOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Conversations
                </span>
                <button
                  type="button"
                  onClick={() => setMobileHistoryOpen(false)}
                  aria-label="Close history drawer"
                  className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ConversationHistory
                conversations={conversations}
                activeConversationId={activeConversationId}
                isLoading={conversationsQuery.isLoading}
                isError={conversationsQuery.isError}
                hasMore={hasMore}
                privacyHidden={privacyHidden}
                onNewConversation={() => {
                  setStatusNotice(null);
                  setMobileHistoryOpen(false);
                  startNewConversation();
                }}
                onSelectConversation={handleSelectConversation}
                onRequestDelete={setDeleteTarget}
                onLoadMore={() => setPageSize((s) => s + 20)}
              />
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col bg-[var(--bg-app)]">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(true)}
                aria-label="Open conversation history"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:hidden"
              >
                <History className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setHistoryCollapsed((c) => !c)}
                aria-label={historyCollapsed ? 'Show conversation history' : 'Hide conversation history'}
                title={historyCollapsed ? 'Show history' : 'Hide history'}
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:inline-flex"
              >
                {historyCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <MidasAiIcon className="h-4 w-4" />
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-[var(--text-primary)]">
                  {displayTitle}
                </h2>
                <AssistantStatus
                  status={statusQuery.data}
                  isLoading={statusQuery.isLoading}
                  isError={statusQuery.isError}
                  lastResponseMode={lastAssistant?.responseMode}
                />
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setStatusNotice(null);
                startNewConversation();
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">New chat</span>
            </Button>
          </div>

          {statusNotice && (
            <div className="mx-auto w-full max-w-[820px] px-4 pt-3">
              <Alert variant="info" title="Conversation update">
                {statusNotice}
              </Alert>
            </div>
          )}

          {selectedConversationQuery.isError && (
            <div className="mx-auto w-full max-w-[820px] px-4 pt-3">
              <Alert variant="danger" title="Conversation unavailable">
                Unable to load the selected conversation. It may have been deleted or belong to
                another account.
              </Alert>
            </div>
          )}

          <div className="mx-auto flex min-h-0 w-full max-w-[820px] flex-1 flex-col">
            {messages.length === 0 ? (
              <div className="flex-1 overflow-y-auto px-4 py-6">
                <AssistantWelcome
                  role={user.role}
                  backendSuggestions={suggestionsQuery.data?.suggestions}
                  onSelectSuggestion={(q) => void sendMessage(q)}
                  disabled={isSending}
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
              <div className="px-4 pb-2">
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
              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
                <SuggestedQuestions
                  suggestions={followUpSuggestions.slice(0, 3)}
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
            />
          </div>
        </div>
      </div>

      <DeleteConversationDialog
        open={Boolean(deleteTarget)}
        title={
          privacyHidden
            ? 'Private financial conversation'
            : deleteTarget?.title || 'Financial conversation'
        }
        isDeleting={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
