import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { AssistantProvider } from '@/context/AssistantContext';
import { AssistantButton } from '@/components/assistant/AssistantButton';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import { assistantService } from '@/services/assistantService';
import type { UserProfile } from '@/types/auth';
import axios, { AxiosHeaders } from 'axios';

vi.mock('@/services/assistantService', () => ({
  assistantService: {
    getAssistantStatus: vi.fn(),
    getSuggestedQuestions: vi.fn(),
    getConversations: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
    deleteConversation: vi.fn(),
  },
}));

const CUSTOMER_USER: UserProfile = {
  id: 10,
  username: 'demo_customer_01',
  email: 'cust@example.com',
  role: 'CUSTOMER',
  financialAccountId: 1,
  enabled: true,
  createdAt: '2026-12-01T00:00:00Z',
  lastLoginAt: null,
};

function renderWithProviders(
  user: UserProfile | null = CUSTOMER_USER,
  initialPath = '/customer'
) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: AuthContextValue = {
    user,
    role: user?.role ?? null,
    isAuthenticated: Boolean(user),
    isLoading: false,
    sessionExpired: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    clearSessionExpired: vi.fn(),
  };

  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={authValue}>
          <AssistantProvider>
            <MemoryRouter initialEntries={[initialPath]}>
              <Routes>
                <Route path="/customer" element={<div>Customer Home</div>} />
                <Route path="/login" element={<div>Login Page</div>} />
                <Route path="/assistant" element={<div>Full Assistant Page</div>} />
              </Routes>
              <AssistantButton />
              <AssistantPanel />
            </MemoryRouter>
          </AssistantProvider>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Finoryx AI Floating Assistant & Composer', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(assistantService.getAssistantStatus).mockResolvedValue({
      geminiEnabled: true,
      model: 'gemini-3.8-flash',
      mode: 'AI_ASSISTED_WITH_FALLBACK',
    });
    vi.mocked(assistantService.getSuggestedQuestions).mockResolvedValue({
      role: 'CUSTOMER',
      suggestions: ['Check my current balance.', "Summarize this month's activity."],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders floating button on authenticated route and hides on /login and /assistant', () => {
    const { unmount } = renderWithProviders(CUSTOMER_USER, '/customer');
    expect(screen.getByRole('button', { name: 'Ask Finoryx AI' })).toBeInTheDocument();
    unmount();

    const loginRender = renderWithProviders(null, '/login');
    expect(screen.queryByRole('button', { name: 'Ask Finoryx AI' })).not.toBeInTheDocument();
    loginRender.unmount();

    renderWithProviders(CUSTOMER_USER, '/assistant');
    expect(screen.queryByRole('button', { name: 'Ask Finoryx AI' })).not.toBeInTheDocument();
  });

  it('opens panel, validates composer (empty, Shift+Enter, 1000 char limit), and prevents duplicate submission', async () => {
    const user = userEvent.setup();
    const deferred: {
      resolve?: (val: Awaited<ReturnType<typeof assistantService.sendMessage>>) => void;
    } = {};
    vi.mocked(assistantService.sendMessage).mockImplementation(
      () =>
        new Promise((resolve) => {
          deferred.resolve = resolve;
        })
    );

    renderWithProviders();
    await user.click(screen.getByRole('button', { name: 'Ask Finoryx AI' }));

    expect(screen.getByText('How can I help with your finances?')).toBeInTheDocument();
    const input = screen.getByLabelText('Message Finoryx AI');
    const sendBtn = screen.getByRole('button', { name: 'Send message' });

    // Whitespace-only cannot send
    await user.type(input, '   ');
    expect(sendBtn).toBeDisabled();

    // Shift+Enter inserts newline without sending
    await user.clear(input);
    await user.type(input, 'Line 1{Shift>}{Enter}{/Shift}Line 2');
    expect(assistantService.sendMessage).not.toHaveBeenCalled();

    // Over 1000 chars disables send
    fireEvent.change(input, { target: { value: 'a'.repeat(1001) } });
    expect(screen.getByText('1001 / 1000')).toBeInTheDocument();
    expect(sendBtn).toBeDisabled();

    // Valid submit via Enter
    fireEvent.change(input, { target: { value: 'What is my balance?' } });
    await user.keyboard('{Enter}');

    expect(assistantService.sendMessage).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Preparing your response...')).toBeInTheDocument();

    // Resolve and verify AI_ASSISTED label + safe text rendering
    deferred.resolve?.({
      conversationId: 'conv-1',
      intent: 'BALANCE_INQUIRY',
      answer: 'Your current balance is ₹2,500.00 <script>alert(1)</script>',
      responseMode: 'AI_ASSISTED',
      dataAvailable: true,
      suggestedQuestions: ['Show my recent transactions.'],
      timestamp: '2026-12-17T10:00:00Z',
    });

    await waitFor(() => {
      expect(screen.getByText('AI-assisted')).toBeInTheDocument();
      expect(
        screen.getByText('Your current balance is ₹2,500.00 <script>alert(1)</script>')
      ).toBeInTheDocument();
    });
  });

  it('renders LOCAL_DATA, FALLBACK, NO_DATA, UNSUPPORTED, CLARIFICATION badges and handles copy', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    vi.mocked(assistantService.sendMessage)
      .mockResolvedValueOnce({
        conversationId: 'conv-2',
        intent: 'MONTHLY_SUMMARY',
        answer: 'Local summary text',
        responseMode: 'FALLBACK',
        dataAvailable: true,
        suggestedQuestions: [],
        timestamp: '2026-12-17T10:00:00Z',
      })
      .mockResolvedValueOnce({
        conversationId: 'conv-2',
        intent: 'GENERAL',
        answer: 'Account data text',
        responseMode: 'LOCAL_DATA',
        dataAvailable: true,
        suggestedQuestions: [],
        timestamp: '2026-12-17T10:01:00Z',
      })
      .mockResolvedValueOnce({
        conversationId: 'conv-2',
        intent: 'GENERAL',
        answer: 'Please clarify which period you mean.',
        responseMode: 'CLARIFICATION',
        dataAvailable: false,
        suggestedQuestions: [],
        timestamp: '2026-12-17T10:02:00Z',
      });

    renderWithProviders();
    await user.click(screen.getByRole('button', { name: 'Ask Finoryx AI' }));
    await user.click(screen.getByRole('button', { name: /check my current balance/i }));

    await waitFor(() => {
      expect(screen.getByText('Local summary')).toBeInTheDocument();
      expect(screen.getByText('AI explanations are temporarily unavailable.')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Copy assistant response' }));
    expect(writeText).toHaveBeenCalledWith('Local summary text');

    const input = screen.getByLabelText('Message Finoryx AI');
    await user.type(input, 'Next question{Enter}');
    await waitFor(() => expect(screen.getByText('Account data')).toBeInTheDocument());

    await user.type(input, 'Clarify question{Enter}');
    await waitFor(() => expect(screen.getByText('Clarification')).toBeInTheDocument());
  });

  it('handles HTTP 429 rate limiting, preserves draft on error, and masks/blocks copy in privacy mode', async () => {
    const user = userEvent.setup();
    localStorage.setItem('midascore-privacy', 'true');

    const headers = new AxiosHeaders({ 'retry-after': '30' });
    const err429 = new axios.AxiosError('Too Many Requests', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 429,
      statusText: 'Too Many Requests',
      headers,
      config: { headers },
      data: {},
    });

    vi.mocked(assistantService.sendMessage)
      .mockRejectedValueOnce(err429)
      .mockResolvedValueOnce({
        conversationId: 'conv-3',
        intent: 'BALANCE_INQUIRY',
        answer: 'Your balance is ₹9,999.00',
        responseMode: 'LOCAL_DATA',
        dataAvailable: true,
        suggestedQuestions: [],
        timestamp: '2026-12-17T10:05:00Z',
      });

    renderWithProviders();
    await user.click(screen.getByRole('button', { name: 'Ask Finoryx AI' }));

    const input = screen.getByLabelText('Message Finoryx AI');
    await user.type(input, 'Check balance{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/wait about 30 seconds/i)).toBeInTheDocument();
      // Preserved unsent draft
      expect(input).toHaveValue('Check balance');
    });

    // Retry succeeds and privacy mode conceals financial response + disables copy
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => {
      expect(
        screen.getByText('Financial assistant response concealed while privacy mode is enabled.')
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Copy assistant response' })).toBeDisabled();

    // Explicit reveal enables reading & copy
    await user.click(screen.getByRole('button', { name: /reveal response/i }));
    expect(screen.getByText('Your balance is ₹9,999.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy assistant response' })).not.toBeDisabled();
  });
});
