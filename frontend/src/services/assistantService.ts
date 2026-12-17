import { apiClient } from './apiClient';
import type {
  AssistantStatusDto,
  ChatRequest,
  ChatResponse,
  ConversationDto,
  SuggestedQuestionsDto,
} from '@/types/assistant';
import type { PageResponse } from '@/types/fraud';

const ASSISTANT_CHAT_TIMEOUT_MS = 75_000;

export const assistantService = {
  async sendMessage(payload: ChatRequest, signal?: AbortSignal): Promise<ChatResponse> {
    const response = await apiClient.post<ChatResponse>('/assistant/chat', payload, {
      timeout: ASSISTANT_CHAT_TIMEOUT_MS,
      signal,
    });
    return response.data;
  },

  async getAssistantStatus(signal?: AbortSignal): Promise<AssistantStatusDto> {
    const response = await apiClient.get<AssistantStatusDto>('/assistant/status', { signal });
    return response.data;
  },

  async getSuggestedQuestions(signal?: AbortSignal): Promise<SuggestedQuestionsDto> {
    const response = await apiClient.get<SuggestedQuestionsDto>('/assistant/suggestions', { signal });
    return response.data;
  },

  async getConversations(page = 0, size = 20, signal?: AbortSignal): Promise<PageResponse<ConversationDto>> {
    const response = await apiClient.get<PageResponse<ConversationDto>>('/assistant/conversations', {
      params: { page, size },
      signal,
    });
    return response.data;
  },

  async getConversation(conversationId: string, signal?: AbortSignal): Promise<ConversationDto> {
    const response = await apiClient.get<ConversationDto>(
      `/assistant/conversations/${encodeURIComponent(conversationId)}`,
      { signal }
    );
    return response.data;
  },

  async deleteConversation(conversationId: string): Promise<{ status: string; conversationId: string }> {
    const response = await apiClient.delete<{ status: string; conversationId: string }>(
      `/assistant/conversations/${encodeURIComponent(conversationId)}`
    );
    return response.data;
  },
};
