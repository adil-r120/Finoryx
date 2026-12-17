export type FraudPredictionStatusType = 'COMPLETED' | 'UNAVAILABLE' | 'NOT_EVALUATED';

export interface FraudPredictionDto {
  id: number;
  transactionId: string;
  riskScore: number | null;
  riskLevel: string;
  suspicious: boolean;
  predictionStatus: FraudPredictionStatusType;
  modelVersion: string | null;
  createdAt: string;
}

export interface FraudSummaryDto {
  totalPredictions: number;
  suspiciousAlerts: number;
  completed: number;
  unavailable: number;
  notEvaluated: number;
}

export interface CustomerRiskAlertDto {
  transactionId: string;
  amount: number;
  transactionDate: string;
  riskLevel: string;
  predictionStatus: FraudPredictionStatusType;
  predictionTimestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
