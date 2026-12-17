export interface CustomerProfileAnalytics {
  customerId: number;
  customerName: string;
  startDate: string;
  endDate: string;
  timezone: string;
  currentBalance: number;
  lastSuccessfulTransactionAt: string | null;
  mostRecentActivityAt: string | null;
  totalIncoming: number;
  totalOutgoing: number;
  totalIncentives: number;
  netFlow: number;
  transactionCount: number;
  sentTransactionCount: number;
  receivedTransactionCount: number;
  averageOutgoingAmount: number;
  largestOutgoingTransaction: number;
  largestIncomingTransaction: number;
  activeDays: number;
  averageDailyOutgoingAmount: number;
  mostActiveHourUtc: number | null;
  daysSinceLastTransaction: number | null;
  customerSegment: string;
  completedPredictions: number;
  suspiciousTransactions: number;
  highRiskTransactions: number;
  averageRiskScore: number | null;
  latestPredictionStatus: string | null;
  predictionCoverage: number | null;
}

export interface CashFlowPoint {
  periodStart: string;
  incomingAmount: number;
  outgoingAmount: number;
  incentiveAmount: number;
  netFlow: number;
  incomingCount: number;
  outgoingCount: number;
}

export interface SegmentSummaryDto {
  segment: string;
  customerCount: number;
  customerPercentage: number;
  aggregateTransactionValue: number;
  averageTransactionCount: number;
}

export interface CustomerCashFlowResponse {
  startDate: string;
  endDate: string;
  timezone: string;
  segments?: SegmentSummaryDto[];
  cashFlow: CashFlowPoint[];
}

export interface RankedCustomerDto {
  rank: number;
  customerId: number;
  customerName: string;
  totalSent: number;
  totalReceived: number;
  transactionCount: number;
  totalIncentives: number;
}

export interface CustomerRankingResponse {
  startDate: string;
  endDate: string;
  timezone: string;
  sortBy: string;
  limit: number;
  customers: RankedCustomerDto[];
}

export interface FinancialOverviewDto {
  startDate: string;
  endDate: string;
  timezone: string;
  totalAccounts: number;
  totalAccountBalance: number;
  totalTransactionValue: number;
  totalTransactions: number;
  successfulTransactions: number;
  rejectedTransactions: number;
  failedTransactions: number;
  pendingTransactions: number;
  totalIncentives: number;
  averageTransactionValue: number;
  highestTransaction: number;
  lowestTransaction: number;
  successRate: number | null;
  rejectionRate: number | null;
  suspiciousTransactions: number;
  activeCustomers: number;
}

export interface TrendPoint {
  periodStart: string;
  transactionCount: number;
  transactionValue: number;
  averageAmount: number;
  incentiveAmount: number;
  rejectedCount: number;
  failedCount: number;
  suspiciousCount: number;
}

export interface TransactionTrendDto {
  interval: string;
  startDate: string;
  endDate: string;
  timezone: string;
  data: TrendPoint[];
}

export interface RejectionCategoryDto {
  category: string;
  count: number;
  percentage: number;
}

export interface TransactionStatusDto {
  startDate: string;
  endDate: string;
  timezone: string;
  totalAttempts: number;
  successfulTransactions: number;
  rejectedTransactions: number;
  failedTransactions: number;
  pendingTransactions: number;
  successPercentage: number | null;
  rejectionPercentage: number | null;
  failurePercentage: number | null;
  rejectionReasons?: RejectionCategoryDto[];
}

export interface MetricComparisonDto {
  metric: string;
  currentValue: number | null;
  previousValue: number | null;
  absoluteChange: number | null;
  percentageChange: number | null;
  percentagePointChange: number | null;
  direction: 'INCREASE' | 'DECREASE' | 'UNCHANGED' | 'INSUFFICIENT_DATA' | string;
}

export interface FinancialComparisonDto {
  comparisonType?: string;
  currentStartDate: string;
  currentEndDate: string;
  previousStartDate: string;
  previousEndDate: string;
  timezone?: string;
  currentValue: number;
  previousValue: number;
  valueChangePercentage: number | null;
  currentCount: number;
  previousCount: number;
  countChangePercentage: number | null;
  comparisons?: MetricComparisonDto[];
}

export interface RiskBucketDto {
  riskLevel: string;
  count: number;
  percentage: number | null;
}

export interface FraudTrendPointDto {
  periodStart: string;
  totalPredictions: number;
  suspiciousPredictions: number;
  highRiskPredictions: number;
  averageRiskScore: number | null;
  unavailableCount: number;
}

export interface FraudAnalyticsOverviewDto {
  startDate?: string;
  endDate?: string;
  timezone?: string;
  totalPredictions: number;
  completedPredictions: number;
  unavailablePredictions?: number;
  notEvaluatedPredictions?: number;
  suspiciousTransactions?: number;
  suspiciousCount?: number;
  nonSuspiciousCompletedPredictions?: number;
  highRiskPredictions?: number;
  averageRiskScore?: number | null;
  highestRiskScore?: number | null;
  suspiciousRate: number | null;
  predictionCoverage: number | null;
  suspiciousSettledAmount?: number;
  riskDistribution?: RiskBucketDto[];
  trends?: FraudTrendPointDto[];
  totalEligibleTransactions?: number;
  transactionsWithoutPredictionRecords?: number;
  suspiciousTransactionValuePercentage?: number | null;
  mlServicePredictions?: number;
  syntheticDemoPredictions?: number;
}

export interface BusinessOverviewDto {
  startDate: string;
  endDate: string;
  timezone: string;
  calendarDays: number;
  totalRegisteredAccounts: number;
  eligibleCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  insufficientDataCustomers: number;
  totalAttempts: number;
  successfulTransactions: number;
  rejectedTransactions: number;
  failedTransactions: number;
  pendingTransactions: number;
  totalSettledValue: number;
  totalIncentives: number;
  averageTransactionValue: number;
  highestTransactionValue: number;
  lowestTransactionValue: number;
  averageDailyTransactionValue: number;
  averageDailyTransactionCount: number;
  transactionSuccessRate: number | null;
  transactionRejectionRate: number | null;
  transactionFailureRate: number | null;
  customerActivityRate: number | null;
  averageTransactionsPerActiveCustomer: number | null;
  incentiveToTransactionValueRatio: number | null;
  suspiciousTransactions: number;
}

export interface HourlyPatternDto {
  hour: number;
  transactionCount: number;
  totalSettledAmount: number;
  averageTransactionAmount: number;
}

export interface DayOfWeekPatternDto {
  dayOfWeek: string;
  dayNumber: number;
  transactionCount: number;
  totalAmount: number;
  averageAmount: number;
  successRate: number | null;
}

export interface WeekdayWeekendSummaryDto {
  weekdayTransactionCount: number;
  weekendTransactionCount: number;
  weekdayTransactionValue: number;
  weekendTransactionValue: number;
  weekdayValuePercentage: number | null;
  weekendValuePercentage: number | null;
}

export interface AmountCategoryDistributionDto {
  category: string;
  transactionCount: number;
  totalAmount: number;
  percentageOfTransactions: number | null;
  percentageOfTotalValue: number | null;
}

export interface FailureCategoryItemDto {
  category: string;
  outcomeType: string;
  attemptCount: number;
  percentageContribution: number | null;
}

export interface FailureAnalysisSummaryDto {
  totalRejectedAndFailedAttempts: number;
  mostFrequentRejectionReason: string | null;
  mostFrequentSystemFailureCategory: string | null;
  categories: FailureCategoryItemDto[];
}

export interface TransactionPatternsDto {
  startDate: string;
  endDate: string;
  timezone: string;
  peakHour: number | null;
  hourlyDistribution: HourlyPatternDto[];
  dayOfWeekDistribution: DayOfWeekPatternDto[];
  weekdayVsWeekend: WeekdayWeekendSummaryDto;
  amountDistribution: AmountCategoryDistributionDto[];
  failureAnalysis: FailureAnalysisSummaryDto;
}

export interface CustomerInsightsDto {
  startDate: string;
  endDate: string;
  timezone: string;
  totalCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  insufficientDataCustomers: number;
  highActivityCustomers: number;
  moderateActivityCustomers: number;
  lowActivityCustomers: number;
  customerActivityPercentage: number | null;
  averageCustomerBalance: number;
  averageOutgoingTransactionAmount: number;
  averageIncomingTransactionAmount: number;
  totalOutgoingPrincipalValue: number;
  top5CustomersOutgoingValue: number;
  top5ConcentrationPercentage: number | null;
  top10CustomersOutgoingValue: number;
  top10ConcentrationPercentage: number | null;
}

export interface ModelMetricEntryDto {
  modelVersion: string;
  algorithm: string;
  datasetName: string;
  evaluationSplit: string;
  transactionCategory: string;
  decisionThreshold: number;
  totalEvaluationRecords: number;
  actualFraudCount: number;
  truePositives: number | null;
  trueNegatives: number | null;
  falsePositives: number | null;
  falseNegatives: number | null;
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1Score: number | null;
  rocAuc: number | null;
  averagePrecision: number | null;
  falsePositiveRate: number | null;
  falseNegativeRate: number | null;
}

export interface ModelComparisonSummaryDto {
  baselineVersion: string;
  candidateVersion: string;
  evaluationSplit: string;
  transactionCategory: string;
  precisionImprovement: number | null;
  recallChange: number | null;
  f1ScoreImprovement: number | null;
  falsePositiveReduction: number | null;
  falsePositiveReductionPercentage: number | null;
  falseNegativeIncrease: number | null;
  detectedFraudChange: number | null;
}

export interface ModelPerformanceDto {
  evaluationType: string;
  datasetName: string;
  available: boolean;
  message: string;
  evaluations: ModelMetricEntryDto[];
  comparison: ModelComparisonSummaryDto | null;
}

export interface BusinessInsightDto {
  category: string;
  title: string;
  description: string;
  currentValue: number | null;
  previousValue: number | null;
  change: number | null;
  trend: string;
  reportingPeriod: string;
}

export interface BusinessInsightsDto {
  startDate: string;
  endDate: string;
  timezone: string;
  insights: BusinessInsightDto[];
}
