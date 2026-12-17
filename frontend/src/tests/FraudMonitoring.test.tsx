import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { FraudMonitoringPage } from '@/pages/fraud/FraudMonitoringPage';
import { ModelPerformancePage } from '@/pages/fraud/ModelPerformancePage';
import { MyRiskAlertsPage } from '@/pages/fraud/MyRiskAlertsPage';
import { analyticsService } from '@/services/analyticsService';
import { fraudService } from '@/services/fraudService';

vi.mock('@/services/analyticsService', () => ({
  analyticsService: {
    getFraudOverview: vi.fn(),
    getFraudTrends: vi.fn(),
    getRiskDistribution: vi.fn(),
    getModelPerformance: vi.fn(),
  },
}));

vi.mock('@/services/fraudService', () => ({
  fraudService: {
    getPredictions: vi.fn(),
    getMyAlerts: vi.fn(),
  },
}));

describe('Fraud Monitoring & Customer Risk Alerts', () => {
  it('renders FraudMonitoringPage, tracks UNAVAILABLE separately, and opens FraudDetailsDrawer', async () => {
    const user = userEvent.setup();
    vi.mocked(analyticsService.getFraudOverview).mockResolvedValue({
      totalPredictions: 5,
      completedPredictions: 4,
      unavailablePredictions: 1,
      suspiciousTransactions: 1,
      highRiskPredictions: 1,
      suspiciousRate: 25,
      predictionCoverage: 80,
      suspiciousSettledAmount: 15000,
    });
    vi.mocked(analyticsService.getFraudTrends).mockResolvedValue({
      totalPredictions: 5,
      completedPredictions: 4,
      suspiciousRate: 25,
      predictionCoverage: 80,
      trends: [],
    });
    vi.mocked(analyticsService.getRiskDistribution).mockResolvedValue({
      totalPredictions: 5,
      completedPredictions: 4,
      suspiciousRate: 25,
      predictionCoverage: 80,
      riskDistribution: [
        { riskLevel: 'HIGH', count: 1, percentage: 20 },
        { riskLevel: 'UNAVAILABLE', count: 1, percentage: 20 },
      ],
    });
    vi.mocked(fraudService.getPredictions).mockResolvedValue({
      content: [
        {
          id: 1,
          transactionId: 'tx-risk-900',
          riskScore: 0.9663,
          riskLevel: 'HIGH',
          suspicious: true,
          predictionStatus: 'COMPLETED',
          modelVersion: '1.1.0',
          createdAt: '2026-12-17T10:00:00Z',
        },
      ],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 15,
    });

    const authValue: AuthContextValue = {
      user: {
        id: 1,
        username: 'admin_fraud',
        email: 'admin@example.com',
        role: 'ADMIN',
        enabled: true,
        financialAccountId: null,
        createdAt: '2026-12-01T00:00:00Z',
        lastLoginAt: null,
      },
      role: 'ADMIN',
      isAuthenticated: true,
      isLoading: false,
      sessionExpired: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      clearSessionExpired: vi.fn(),
    };

    render(
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider>
          <AuthContext.Provider value={authValue}>
            <MemoryRouter>
              <FraudMonitoringPage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText(/96\.63 \/ 100/)).toBeInTheDocument());
    expect(screen.getByText(/non-blocking ml risk monitoring/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /inspect/i }));
    expect(await screen.findByRole('dialog', { name: /risk prediction details/i })).toBeInTheDocument();
    expect(screen.getByText(/does not confirm fraudulent activity/i)).toBeInTheDocument();
  });

  it('renders ModelPerformancePage with confusion matrix, filters, and v1.0.0 vs v1.1.0 comparison', async () => {
    const user = userEvent.setup();
    vi.mocked(analyticsService.getModelPerformance).mockResolvedValue({
      evaluationType: 'OFFLINE_PAYSIM_EVALUATION',
      datasetName: 'PaySim',
      available: true,
      message: 'Offline PaySim benchmark evaluation metrics.',
      evaluations: [
        {
          modelVersion: '1.0.0',
          algorithm: 'RandomForestClassifier',
          datasetName: 'PaySim',
          evaluationSplit: 'TEST',
          transactionCategory: 'ALL',
          decisionThreshold: 0.8,
          totalEvaluationRecords: 918617,
          actualFraudCount: 4006,
          truePositives: 2043,
          trueNegatives: 906833,
          falsePositives: 7778,
          falseNegatives: 1963,
          accuracy: 0.9894,
          precision: 0.208,
          recall: 0.51,
          f1Score: 0.2955,
          rocAuc: 0.9436,
          averagePrecision: 0.3972,
          falsePositiveRate: 0.0085,
          falseNegativeRate: 0.49,
        },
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
      ],
      comparison: {
        baselineVersion: '1.0.0',
        candidateVersion: '1.1.0',
        evaluationSplit: 'TEST',
        transactionCategory: 'ALL',
        precisionImprovement: 0.312,
        recallChange: -0.1273,
        f1ScoreImprovement: 0.1454,
        falsePositiveReduction: 6363,
        falsePositiveReductionPercentage: 81.81,
        falseNegativeIncrease: 510,
        detectedFraudChange: -510,
      },
    });

    const authValue: AuthContextValue = {
      user: {
        id: 2,
        username: 'analyst_ml',
        email: 'analyst@example.com',
        role: 'ANALYST',
        enabled: true,
        financialAccountId: null,
        createdAt: '2026-12-01T00:00:00Z',
        lastLoginAt: null,
      },
      role: 'ANALYST',
      isAuthenticated: true,
      isLoading: false,
      sessionExpired: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      clearSessionExpired: vi.fn(),
    };

    render(
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider>
          <AuthContext.Provider value={authValue}>
            <MemoryRouter>
              <ModelPerformancePage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    const p52 = await screen.findAllByText('52.00%');
    expect(p52.length).toBeGreaterThan(0);
    expect(screen.getByText('9,13,196')).toBeInTheDocument();
    expect(screen.getByText(/81\.8%/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/model version/i), '1.0.0');
    const p20 = await screen.findAllByText('20.80%');
    expect(p20.length).toBeGreaterThan(0);
  });

  it('renders customer-scoped MyRiskAlertsPage empty state', async () => {
    vi.mocked(fraudService.getMyAlerts).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 15,
    });

    const authValue: AuthContextValue = {
      user: {
        id: 3,
        username: 'cust_alerts',
        email: 'alerts@example.com',
        role: 'CUSTOMER',
        enabled: true,
        financialAccountId: 8,
        createdAt: '2026-12-01T00:00:00Z',
        lastLoginAt: null,
      },
      role: 'CUSTOMER',
      isAuthenticated: true,
      isLoading: false,
      sessionExpired: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      clearSessionExpired: vi.fn(),
    };

    render(
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider>
          <AuthContext.Provider value={authValue}>
            <MemoryRouter>
              <MyRiskAlertsPage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() =>
      expect(screen.getByText(/no suspicious transactions were recorded/i)).toBeInTheDocument()
    );
  });
});
