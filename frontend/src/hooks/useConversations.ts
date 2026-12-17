import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { assistantService } from '@/services/assistantService';

export function useConversations(page = 0, size = 20) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['assistant-conversations', user?.id, page, size],
    queryFn: ({ signal }) => assistantService.getConversations(page, size, signal),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
}

export function useDeleteConversation() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) => assistantService.deleteConversation(conversationId),
    onSuccess: (_data, conversationId) => {
      void queryClient.invalidateQueries({
        queryKey: ['assistant-conversations', user?.id],
      });
      void queryClient.removeQueries({
        queryKey: ['assistant-conversation', user?.id, conversationId],
      });
    },
  });
}
