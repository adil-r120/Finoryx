import { createContext } from 'react';
import type { AssistantErrorInfo, ChatMessageDto } from '@/types/assistant';

export interface AssistantContextValue {
  isOpen: boolean;
  activeConversationId: string | null;
  activeTitle: string | null;
  messages: ChatMessageDto[];
  followUpSuggestions: string[];
  draft: string;
  isSending: boolean;
  loadingPhase: string;
  error: AssistantErrorInfo | null;
  hideLauncher: boolean;
  openAssistant: (prefill?: string) => void;
  closeAssistant: () => void;
  startNewConversation: () => void;
  loadConversationIntoState: (conversationId: string, title: string, messages: ChatMessageDto[]) => void;
  sendMessage: (overrideText?: string) => Promise<void>;
  stopWaiting: () => void;
  setDraft: (value: string) => void;
  setHideLauncher: (hidden: boolean) => void;
  clearError: () => void;
  handleConversationDeleted: (conversationId: string) => void;
}

export const AssistantContext = createContext<AssistantContextValue | null>(null);
