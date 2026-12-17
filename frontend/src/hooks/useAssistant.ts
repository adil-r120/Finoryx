import { useContext } from 'react';
import { AssistantContext } from '@/context/assistantContextValue';

export function useAssistant() {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistant must be used within an AssistantProvider');
  }
  return ctx;
}

export function useOptionalAssistant() {
  return useContext(AssistantContext);
}
