import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { AssistantProvider } from '@/context/AssistantContext';
import { AssistantPage } from '@/pages/assistant/AssistantPage';
import { assistantService } from '@/services/assistantService';
import type { UserProfile } from '@/types/auth';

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

const ANALYST_USER: UserProfile = {
  id: 3,
  username: 'demo_analyst',
  email: 'analyst@example.com',
  role: 'ANALYST',
  financialAccountId: null,
  enabled: true,
  createdAt: '2026-12-01T00:00:00Z',
  lastLoginAt: null,
};

function renderAssistantPage(user: UserProfile = ANALYST_USER) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: AuthContextValue = {
    user,
    role: user.role,
    isAuthenticated: true,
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
            <MemoryRouter initialEntries={['/assistant']}>
              <Routes>
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/login" element={<div>Login</div>} />
              </Routes>
            </MemoryRouter>
          </AssistantProvider>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('AssistantPage, Conversation History & Security', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(assistantService.getAssistantStatus).mockResolvedValue({
      geminiEnabled: false,
      model: 'gemini-3.8-flash',
      mode: 'LOCAL_FALLBACK',
    });
    vi.mocked(assistantService.getSuggestedQuestions).mockResolvedValue({
      role: 'ANALYST',
      suggestions: ['Show transaction trends.', 'Summarize prediction coverage.'],
    });
    vi.mocked(assistantService.getConversations).mockResolvedValue({
      content: [
        {
          conversationId: 'c-101',
          title: 'Monthly Platform Overview',
          lastIntent: 'PLATFORM_OVERVIEW',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [
            {
              id: 1,
              role: 'USER',
              content: 'Show platform overview',
              createdAt: new Date().toISOString(),
            },
            {
              id: 2,
              role: 'ASSISTANT',
              content: 'Platform settled volume is ₹2,87,845.23.',
              responseMode: 'LOCAL_DATA',
              createdAt: new Date().toISOString(),
            },
          ],
        },
      ],
      totalElements: 1,
      totalPages: 2,
      number: 0,
      size: 20,
    });
    vi.mocked(assistantService.deleteConversation).mockResolvedValue({
      status: 'DELETED',
      conversationId: 'c-101',
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('loads conversation history, supports selection, pagination, follow-up, and deletion confirmation', async () => {
    const user = userEvent.setup();
    vi.mocked(assistantService.sendMessage).mockResolvedValue({
      conversationId: 'c-101',
      intent: 'FINANCIAL_COMPARISON',
      answer: 'Last month volume was ₹2,10,000.00.',
      responseMode: 'LOCAL_DATA',
      dataAvailable: true,
      suggestedQuestions: [],
      timestamp: new Date().toISOString(),
    });

    renderAssistantPage();

    await waitFor(() => {
      expect(screen.getByText('Monthly Platform Overview')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Load more' })).toBeInTheDocument();

    // Select conversation and send follow-up reusing conversationId
    await user.click(screen.getByText('Monthly Platform Overview'));
    expect(screen.getByText('Platform settled volume is ₹2,87,845.23.')).toBeInTheDocument();

    const input = screen.getByLabelText('Message Finoryx AI');
    await user.type(input, 'What about last month?{Enter}');
    await waitFor(() => {
      expect(assistantService.sendMessage).toHaveBeenCalledWith(
        { message: 'What about last month?', conversationId: 'c-101' },
        expect.anything()
      );
      expect(screen.getByText('Last month volume was ₹2,10,000.00.')).toBeInTheDocument();
    });

    // Delete conversation via confirmation modal
    await user.click(screen.getByRole('button', { name: /delete conversation monthly platform overview/i }));
    expect(
      screen.getByText('Delete this conversation? This action cannot be undone.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(assistantService.deleteConversation).toHaveBeenCalledWith('c-101');
      expect(screen.getByText('Conversation deleted.')).toBeInTheDocument();
    });
  }, 15_000);

  it('does not expose any Gemini API key in frontend environment variables', () => {
    const envKeys = Object.keys(import.meta.env);
    expect(envKeys.some((k) => k.toLowerCase().includes('gemini'))).toBe(false);
  });
});
