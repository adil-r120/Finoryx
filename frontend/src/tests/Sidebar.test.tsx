import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Sidebar } from '@/components/layout/Sidebar';

describe('Sidebar', () => {
  it('renders role-specific navigation for CUSTOMER, ADMIN, and ANALYST', () => {
    const { rerender } = render(
      <MemoryRouter>
        <Sidebar role="CUSTOMER" collapsed={false} onToggleCollapse={vi.fn()} onLogout={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByText('Transfer Money')).toBeInTheDocument();
    expect(screen.getByText('My Analytics')).toBeInTheDocument();
    expect(screen.getByText('Risk Alerts')).toBeInTheDocument();
    expect(screen.queryByText('SOON')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <Sidebar role="ADMIN" collapsed={false} onToggleCollapse={vi.fn()} onLogout={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByText('Customer 360')).toBeInTheDocument();
    expect(screen.getByText('Fraud Monitoring')).toBeInTheDocument();
    expect(screen.queryByText('Transfer Money')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <Sidebar role="ANALYST" collapsed={false} onToggleCollapse={vi.fn()} onLogout={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByText('Customer Segments')).toBeInTheDocument();
    expect(screen.getByText('Fraud Analytics')).toBeInTheDocument();
    expect(screen.queryByText('Transfer Money')).not.toBeInTheDocument();
  });

  it('calls toggle collapse handler', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();

    render(
      <MemoryRouter>
        <Sidebar role="CUSTOMER" collapsed={false} onToggleCollapse={onToggle} onLogout={vi.fn()} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /collapse sidebar/i }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
