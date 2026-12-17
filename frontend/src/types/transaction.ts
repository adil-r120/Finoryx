export type TransactionStatusType = 'SUCCESS' | 'REJECTED' | 'FAILED' | 'PENDING';

export interface AccountPartyRef {
  id: number;
  name?: string;
}

export interface TransactionRecordDto {
  id: number;
  transactionId: string;
  sender: AccountPartyRef;
  recipient: AccountPartyRef;
  amount: number;
  incentive: number;
  status: TransactionStatusType;
  createdAt: string;
  completedAt: string | null;
  failureReason: string | null;
}

export interface TransferRequestPayload {
  recipientId: number;
  amount: number;
}

export interface TransferResponseDto {
  success: boolean;
  transactionId: string | null;
  status: string;
  message: string;
  senderNewBalance: number | null;
  recipientNewBalance: number | null;
  incentive: number | null;
}
