import { apiClient } from './apiClient';
import type {
  TransactionRecordDto,
  TransferRequestPayload,
  TransferResponseDto,
} from '@/types/transaction';

export const transactionService = {
  async getMyTransactions(): Promise<TransactionRecordDto[]> {
    const { data } = await apiClient.get<TransactionRecordDto[]>('/transactions/me');
    return data;
  },

  async getAdminTransactionHistory(page = 0, size = 100): Promise<TransactionRecordDto[]> {
    const { data } = await apiClient.get<TransactionRecordDto[]>('/transactions/history', {
      params: { page, size },
    });
    return data;
  },

  async submitTransfer(
    payload: TransferRequestPayload,
    idempotencyKey: string
  ): Promise<TransferResponseDto> {
    const { data } = await apiClient.post<TransferResponseDto>(
      '/transactions/transfer',
      payload,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        timeout: 20000,
      }
    );
    return data;
  },
};
