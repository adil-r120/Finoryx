import axios from 'axios';
import type { ApiErrorPayload } from '@/types/api';

export function getErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;

    if (!error.response) {
      return 'Unable to reach the MidasCore backend service. Verify the server is running and try again.';
    }
    if (status === 429) {
      return serverMessage || 'Too many requests. Please wait a moment before trying again.';
    }
    if (status === 401) {
      return serverMessage || 'Invalid credentials or your session has expired.';
    }
    if (status === 403) {
      return serverMessage || 'You do not have permission to perform this action.';
    }
    if (status && status >= 500) {
      return 'The service is temporarily unavailable. Please try again shortly.';
    }
    if (serverMessage && serverMessage.trim().length > 0) {
      return serverMessage;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}
