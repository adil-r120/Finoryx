import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { assistantService } from '@/services/assistantService';

export function useConversationMessages(conversationId: string | null) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['assistant-conversation', user?.id, conversationId],
    queryFn: ({ signal }) => assistantService.getConversation(conversationId!, signal),
    enabled: Boolean(user && conversationId),
    staleTime: 15_000,
  });
}
