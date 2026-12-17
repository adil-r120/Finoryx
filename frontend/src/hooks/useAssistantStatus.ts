import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { assistantService } from '@/services/assistantService';

export function useAssistantStatus() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['assistant-status', user?.id],
    queryFn: ({ signal }) => assistantService.getAssistantStatus(signal),
    enabled: Boolean(user),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useSuggestedQuestions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['assistant-suggestions', user?.id, user?.role],
    queryFn: ({ signal }) => assistantService.getSuggestedQuestions(signal),
    enabled: Boolean(user),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}
