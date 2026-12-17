import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { assistantService } from '@/services/assistantService';
import { looksLikeCredentialOrToken, parseAssistantError } from '@/utils/formatChatTime';
import type { AssistantErrorInfo, ChatMessageDto } from '@/types/assistant';
import { AssistantContext, type AssistantContextValue } from './assistantContextValue';

export function AssistantProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [followUpSuggestions, setFollowUpSuggestions] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState('Preparing your response...');
  const [error, setError] = useState<AssistantErrorInfo | null>(null);
  const [hideLauncher, setHideLauncher] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const timersRef = useRef<number[]>([]);
  const sendingRef = useRef(false);
  const lastUserIdRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const resetAllState = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    clearTimers();
    sendingRef.current = false;
    setIsOpen(false);
    setActiveConversationId(null);
    setActiveTitle(null);
    setMessages([]);
    setFollowUpSuggestions([]);
    setDraft('');
    setIsSending(false);
    setLoadingPhase('Preparing your response...');
    setError(null);
    setHideLauncher(false);
  }, [clearTimers]);

  // Clear all conversation state on logout or user identity switch
  useEffect(() => {
    const currentId = user?.id ?? null;
    if (currentId === null || (lastUserIdRef.current !== null && lastUserIdRef.current !== currentId)) {
      resetAllState();
    }
    lastUserIdRef.current = currentId;
  }, [user?.id, resetAllState]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      clearTimers();
    };
  }, [clearTimers]);

  const openAssistant = useCallback((prefill?: string) => {
    if (typeof prefill === 'string' && prefill.trim().length > 0) {
      setDraft(prefill.trim());
    }
    setIsOpen(true);
  }, []);

  const closeAssistant = useCallback(() => {
    setIsOpen(false);
  }, []);

  const startNewConversation = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    clearTimers();
    sendingRef.current = false;
    setActiveConversationId(null);
    setActiveTitle(null);
    setMessages([]);
    setFollowUpSuggestions([]);
    setIsSending(false);
    setError(null);
  }, [clearTimers]);

  const loadConversationIntoState = useCallback(
    (conversationId: string, title: string, loadedMessages: ChatMessageDto[]) => {
      setActiveConversationId(conversationId);
      setActiveTitle(title);
      setMessages(loadedMessages);
      setFollowUpSuggestions([]);
      setError(null);
    },
    []
  );

  const stopWaiting = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    clearTimers();
    sendingRef.current = false;
    setIsSending(false);
  }, [clearTimers]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleConversationDeleted = useCallback(
    (conversationId: string) => {
      if (activeConversationId === conversationId) {
        startNewConversation();
      }
    },
    [activeConversationId, startNewConversation]
  );

  const sendMessage = useCallback(
    async (overrideText?: string) => {
      if (sendingRef.current || !user) {
        return;
      }

      const rawText = overrideText !== undefined ? overrideText : draft;
      const trimmed = rawText.trim();
      if (!trimmed) {
        return;
      }
      if (trimmed.length > 1000) {
        setError({
          status: 400,
          message: 'Messages cannot exceed 1,000 characters.',
          retryable: false,
        });
        return;
      }
      if (looksLikeCredentialOrToken(trimmed)) {
        setError({
          status: 400,
          message: 'Never share passwords, PINs, API keys, or access tokens in chat.',
          retryable: false,
        });
        return;
      }

      sendingRef.current = true;
      setError(null);
      setIsSending(true);
      setLoadingPhase('Preparing your response...');

      if (overrideText === undefined) {
        setDraft('');
      }

      const optimisticUserMessage: ChatMessageDto = {
        id: `local-user-${Date.now()}`,
        role: 'USER',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMessage]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      clearTimers();
      timersRef.current.push(
        window.setTimeout(() => setLoadingPhase('Retrieving financial information...'), 2500),
        window.setTimeout(() => setLoadingPhase('This is taking longer than expected.'), 8000)
      );

      try {
        const res = await assistantService.sendMessage(
          {
            message: trimmed,
            conversationId: activeConversationId,
          },
          controller.signal
        );

        setActiveConversationId(res.conversationId);
        if (!activeTitle) {
          setActiveTitle(trimmed.length > 48 ? `${trimmed.slice(0, 48)}...` : trimmed);
        }

        const assistantMessage: ChatMessageDto = {
          id: `assistant-${Date.now()}`,
          role: 'ASSISTANT',
          content: res.answer,
          intent: res.intent,
          responseMode: res.responseMode,
          createdAt: res.timestamp || new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMessage]);
        setFollowUpSuggestions(Array.isArray(res.suggestedQuestions) ? res.suggestedQuestions : []);

        void queryClient.invalidateQueries({
          queryKey: ['assistant-conversations', user.id],
        });
        if (res.conversationId) {
          void queryClient.invalidateQueries({
            queryKey: ['assistant-conversation', user.id, res.conversationId],
          });
        }
      } catch (err) {
        const parsed = parseAssistantError(err);
        setError(parsed);
        // Preserve unsent input after failure if composer is empty
        if (overrideText === undefined) {
          setDraft((prev) => (prev.trim().length === 0 ? trimmed : prev));
        }
      } finally {
        clearTimers();
        abortControllerRef.current = null;
        sendingRef.current = false;
        setIsSending(false);
        setLoadingPhase('Preparing your response...');
      }
    },
    [user, draft, activeConversationId, activeTitle, clearTimers, queryClient]
  );

  const value = useMemo<AssistantContextValue>(
    () => ({
      isOpen,
      activeConversationId,
      activeTitle,
      messages,
      followUpSuggestions,
      draft,
      isSending,
      loadingPhase,
      error,
      hideLauncher,
      openAssistant,
      closeAssistant,
      startNewConversation,
      loadConversationIntoState,
      sendMessage,
      stopWaiting,
      setDraft,
      setHideLauncher,
      clearError,
      handleConversationDeleted,
    }),
    [
      isOpen,
      activeConversationId,
      activeTitle,
      messages,
      followUpSuggestions,
      draft,
      isSending,
      loadingPhase,
      error,
      hideLauncher,
      openAssistant,
      closeAssistant,
      startNewConversation,
      loadConversationIntoState,
      sendMessage,
      stopWaiting,
      clearError,
      handleConversationDeleted,
    ]
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}
