import axios from 'axios';
import type { AssistantErrorInfo } from '@/types/assistant';

export function formatChatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export function formatConversationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export type ConversationGroupLabel = 'Today' | 'Yesterday' | 'Previous 7 days' | 'Older';

export function getConversationGroup(iso: string, now = new Date()): ConversationGroupLabel {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Older';
  }
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.floor((startOfToday - startOfTarget) / 86_400_000);

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return 'Previous 7 days';
  return 'Older';
}

export function looksLikeCredentialOrToken(text: string): boolean {
  const trimmed = text.trim();
  if (/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(trimmed)) {
    return true;
  }
  if (/^(?:bearer\s+[A-Za-z0-9._-]+|AIza[0-9A-Za-z_-]{20,})$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export function parseAssistantError(error: unknown): AssistantErrorInfo {
  if (axios.isCancel(error) || (error instanceof Error && error.name === 'CanceledError')) {
    return {
      message:
        'Stopped waiting in the browser. Note: cancelling here may not stop backend processing—check conversation history before retrying.',
      retryable: false,
      isAborted: true,
    };
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const retryAfter = error.response?.headers?.['retry-after'] as string | undefined;

    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout')) {
      return {
        status,
        message:
          'The request timed out while waiting for a response. Check conversation history before retrying to avoid duplicate questions.',
        retryable: true,
      };
    }

    if (!error.response) {
      return {
        message: 'Connection unavailable. Please check your network and try again.',
        retryable: true,
      };
    }

    switch (status) {
      case 400:
        return {
          status,
          message: 'Please enter a valid financial question (up to 1,000 characters).',
          retryable: false,
        };
      case 401:
        return {
          status,
          message: 'Your session has expired. Please sign in again.',
          retryable: false,
        };
      case 403:
        return {
          status,
          message: 'You are not authorized to access that financial information.',
          retryable: false,
        };
      case 404:
        return {
          status,
          message: 'That conversation is no longer available.',
          retryable: false,
        };
      case 429: {
        const parsedSeconds = retryAfter && /^\d+$/.test(retryAfter.trim()) ? Number(retryAfter.trim()) : null;
        return {
          status,
          message: parsedSeconds
            ? `Assistant request limit reached. Please wait about ${parsedSeconds} seconds before sending another question.`
            : 'Assistant request limit reached. Please wait a moment before sending another question.',
          retryable: false,
        };
      }
      case 503:
        return {
          status,
          message: 'The assistant service is temporarily unavailable. Please try again shortly.',
          retryable: true,
        };
      default:
        return {
          status,
          message: 'An unexpected error occurred while processing your question. Please try again.',
          retryable: true,
        };
    }
  }

  return {
    message: 'Unable to process your request right now. Please try again.',
    retryable: true,
  };
}
