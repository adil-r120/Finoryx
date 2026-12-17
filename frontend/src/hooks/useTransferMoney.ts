import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionService } from '@/services/transactionService';
import type { TransferRequestPayload, TransferResponseDto } from '@/types/transaction';

interface TransferVariables {
  payload: TransferRequestPayload;
  idempotencyKey: string;
}

export function useTransferMoney() {
  const queryClient = useQueryClient();

  return useMutation<TransferResponseDto, unknown, TransferVariables>({
    mutationFn: ({ payload, idempotencyKey }) =>
      transactionService.submitTransfer(payload, idempotencyKey),
    retry: false,
    onSuccess: (data) => {
      if (data.success) {
        void queryClient.invalidateQueries({ queryKey: ['account-balance'] });
        void queryClient.invalidateQueries({ queryKey: ['transactions'] });
        void queryClient.invalidateQueries({ queryKey: ['customer-profile'] });
        void queryClient.invalidateQueries({ queryKey: ['customer-cash-flow'] });
        void queryClient.invalidateQueries({ queryKey: ['financial-overview'] });
      }
    },
  });
}
