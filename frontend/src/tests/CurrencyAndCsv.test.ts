import { describe, expect, it, vi } from 'vitest';
import {
  formatCurrency,
  formatSignedCurrency,
  MASKED_AMOUNT,
  maskAccountReference,
} from '@/utils/formatCurrency';
import { buildTransactionsCsv } from '@/utils/exportTransactions';
import {
  downloadAccountStatementPdf,
  downloadFraudMonitoringReportPdf,
  downloadModelPerformanceReportPdf,
  downloadMonthlySummaryPdf,
  downloadPlatformFinancialReportPdf,
  downloadTransactionsPdf,
  formatPdfMoney,
  sanitizeReportFilename,
} from '@/utils/exportPdf';
import type { TransactionRecordDto } from '@/types/transaction';

describe('INR Currency Formatting & CSV Export', () => {
  it('formats zero, standard, and large INR amounts with Indian grouping', () => {
    expect(formatCurrency(0)).toBe('₹0.00');
    expect(formatCurrency(1250)).toBe('₹1,250.00');
    expect(formatCurrency(125000)).toBe('₹1,25,000.00');
    expect(formatCurrency(1000000)).toBe('₹10,00,000.00');
    expect(formatCurrency(500, true)).toBe(MASKED_AMOUNT);
    expect(formatSignedCurrency(250, 'INCOMING')).toBe('+₹250.00');
    expect(formatSignedCurrency(250, 'OUTGOING')).toBe('-₹250.00');
    expect(maskAccountReference(12)).toBe('MC-••••-0012');
  });

  it('builds CSV with escaped cells and formula injection neutralization', () => {
    const records: TransactionRecordDto[] = [
      {
        id: 1,
        transactionId: '=cmd|calc',
        sender: { id: 10 },
        recipient: { id: 20 },
        amount: 500,
        incentive: 10,
        status: 'SUCCESS',
        createdAt: '2026-12-17T10:00:00Z',
        completedAt: '2026-12-17T10:00:01Z',
        failureReason: null,
      },
    ];

    const csv = buildTransactionsCsv(records, 10);
    expect(csv).toContain("'=cmd|calc");
    expect(csv).toContain('Outgoing');
    expect(csv).toContain('500.00');
    expect(csv).toContain('MC-••••-0010');
  });

  it('formats PDF money, sanitizes filenames, and generates all 6 PDF reports without throwing', async () => {
    expect(formatPdfMoney(125000.5, true)).toBe('₹1,25,000.50');
    expect(formatPdfMoney(125000.5, false)).toBe('INR 1,25,000.50');
    expect(formatPdfMoney(-2500, true)).toBe('-₹2,500.00');
    expect(formatPdfMoney(null, true)).toBe('Unavailable');
    expect(sanitizeReportFilename('MidasCore/Report:2026*12.pdf')).toBe('MidasCore_Report_2026_12.pdf');

    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    const createMock = vi.fn(() => 'blob:mock-url');
    const revokeMock = vi.fn();
    URL.createObjectURL = createMock;
    URL.revokeObjectURL = revokeMock;

    const sampleTxs: TransactionRecordDto[] = [
      {
        id: 1,
        transactionId: 'tx-very-long-identifier-1234567890-abcdef-ghijkl',
        sender: { id: 10 },
        recipient: { id: 20 },
        amount: 2500,
        incentive: 25,
        status: 'SUCCESS',
        createdAt: '2026-12-15T10:00:00Z',
        completedAt: '2026-12-15T10:00:01Z',
        failureReason: null,
      },
    ];

    await downloadAccountStatementPdf({
      accountId: 10,
      currentBalance: 15000,
      balanceAsOf: '2026-12-17T10:00:00Z',
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      transactions: sampleTxs,
    });
    await downloadTransactionsPdf(sampleTxs, 10, '2026-11-18 to 2026-12-17', 'MidasCore_Transactions_test.pdf');
    await downloadMonthlySummaryPdf({
      monthLabel: '2026-12-01 to 2026-12-17',
      monthTag: '2026-12',
      accountId: 10,
      currentProfile: {
        customerId: 10,
        customerName: 'cust',
        startDate: '2026-12-01',
        endDate: '2026-12-17',
        timezone: 'Asia/Kolkata',
        currentBalance: 15000,
        lastSuccessfulTransactionAt: null,
        mostRecentActivityAt: null,
        totalIncoming: 0,
        totalOutgoing: 2500,
        totalIncentives: 0,
        netFlow: -2500,
        transactionCount: 1,
        sentTransactionCount: 1,
        receivedTransactionCount: 0,
        averageOutgoingAmount: 2500,
        largestOutgoingTransaction: 2500,
        largestIncomingTransaction: 0,
        activeDays: 1,
        averageDailyOutgoingAmount: 2500,
        mostActiveHourUtc: 10,
        daysSinceLastTransaction: 2,
        customerSegment: 'LOW_ACTIVITY',
        completedPredictions: 1,
        suspiciousTransactions: 0,
        highRiskTransactions: 0,
        averageRiskScore: 0.1,
        latestPredictionStatus: 'COMPLETED',
        predictionCoverage: 100,
      },
      previousProfile: null,
      cashFlow: undefined,
    });
    await downloadPlatformFinancialReportPdf({
      overview: {
        startDate: '2026-11-18',
        endDate: '2026-12-17',
        timezone: 'Asia/Kolkata',
        calendarDays: 30,
        totalRegisteredAccounts: 50,
        eligibleCustomers: 50,
        activeCustomers: 45,
        inactiveCustomers: 3,
        insufficientDataCustomers: 2,
        totalAttempts: 1000,
        successfulTransactions: 850,
        rejectedTransactions: 108,
        failedTransactions: 42,
        pendingTransactions: 0,
        totalSettledValue: 877060.69,
        totalIncentives: 8770.64,
        averageTransactionValue: 1031.84,
        highestTransactionValue: 5000,
        lowestTransactionValue: 10,
        averageDailyTransactionValue: 29235.36,
        averageDailyTransactionCount: 28.33,
        transactionSuccessRate: 85,
        transactionRejectionRate: 10.8,
        transactionFailureRate: 4.2,
        customerActivityRate: 90,
        averageTransactionsPerActiveCustomer: 18.89,
        incentiveToTransactionValueRatio: 1,
        suspiciousTransactions: 12,
      },
      segments: [],
    });
    await downloadFraudMonitoringReportPdf(
      {
        totalPredictions: 674,
        completedPredictions: 674,
        unavailablePredictions: 96,
        notEvaluatedPredictions: 80,
        suspiciousTransactions: 12,
        suspiciousRate: 1.78,
        predictionCoverage: 79.29,
        suspiciousSettledAmount: 25000,
        totalEligibleTransactions: 850,
        transactionsWithoutPredictionRecords: 0,
        suspiciousTransactionValuePercentage: 2.85,
        mlServicePredictions: 0,
        syntheticDemoPredictions: 674,
        riskDistribution: [{ riskLevel: 'HIGH', count: 12, percentage: 1.78 }],
      },
      '2026-11-18',
      '2026-12-17'
    );
    await downloadModelPerformanceReportPdf(
      {
        modelVersion: '1.1.0',
        algorithm: 'RandomForestClassifier',
        datasetName: 'PaySim',
        evaluationSplit: 'TEST',
        transactionCategory: 'ALL',
        decisionThreshold: 0.95,
        totalEvaluationRecords: 918617,
        actualFraudCount: 4006,
        truePositives: 1533,
        trueNegatives: 913196,
        falsePositives: 1415,
        falseNegatives: 2473,
        accuracy: null,
        precision: 0.52,
        recall: 0.3827,
        f1Score: 0.4409,
        rocAuc: null,
        averagePrecision: 0.4069,
        falsePositiveRate: 0.0015,
        falseNegativeRate: 0.6173,
      },
      {
        evaluationType: 'OFFLINE_PAYSIM_EVALUATION',
        datasetName: 'PaySim',
        available: true,
        message: 'OK',
        evaluations: [],
        comparison: null,
      }
    );

    expect(createMock).toHaveBeenCalledTimes(6);
    expect(revokeMock).toHaveBeenCalledTimes(6);
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  });
});
