import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/components/auth/LoginForm';

describe('LoginForm', () => {
  it('renders fields and validates empty submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <MemoryRouter>
        <LoginForm onSubmitCredentials={onSubmit} />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/username or email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/username or email is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('toggles password visibility and prevents duplicate submission while loading', async () => {
    const user = userEvent.setup();
    let resolveLogin: () => void;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveLogin = resolve;
        })
    );

    render(
      <MemoryRouter>
        <LoginForm onSubmitCredentials={onSubmit} />
      </MemoryRouter>
    );

    const pwdInput = screen.getByLabelText(/^password$/i);
    expect(pwdInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwdInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/username or email/i), 'demo_user');
    await user.type(pwdInput, 'StrongPass!123');

    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    await user.click(submitBtn);

    await waitFor(() => expect(submitBtn).toBeDisabled());
    await user.click(submitBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    resolveLogin!();
    await waitFor(() => expect(submitBtn).not.toBeDisabled());
  });

  it('displays error message when login fails', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('Invalid username or password.'));

    render(
      <MemoryRouter>
        <LoginForm onSubmitCredentials={onSubmit} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/username or email/i), 'bad_user');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass!123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/invalid username or password/i)).toBeInTheDocument();
  });
});
