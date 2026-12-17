export type AssistantResponseMode =
  | 'AI_ASSISTED'
  | 'LOCAL_DATA'
  | 'FALLBACK'
  | 'UNSUPPORTED'
  | 'NO_DATA'
  | 'CLARIFICATION';

export interface ChatRequest {
  message: string;
  conversationId?: string | null;
}

export interface ChatResponse {
  conversationId: string;
  intent: string;
  answer: string;
  responseMode: AssistantResponseMode | string;
  dataAvailable: boolean;
  suggestedQuestions: string[];
  timestamp: string;
}

export interface ChatMessageDto {
  id: number | string;
  role: 'USER' | 'ASSISTANT' | string;
  content: string;
  intent?: string | null;
  responseMode?: string | null;
  createdAt: string;
}

export interface ConversationDto {
  conversationId: string;
  title: string;
  lastIntent?: string | null;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageDto[];
}

export interface AssistantStatusDto {
  geminiEnabled: boolean;
  model: string;
  mode: string;
}

export interface SuggestedQuestionsDto {
  role: string;
  suggestions: string[];
}

export interface AssistantErrorInfo {
  status?: number;
  message: string;
  retryable: boolean;
  isAborted?: boolean;
}
