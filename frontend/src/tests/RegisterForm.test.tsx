import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { RegisterForm } from '@/components/auth/RegisterForm';

describe('RegisterForm', () => {
  it('validates invalid email and password mismatch', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <MemoryRouter>
        <RegisterForm onSubmitRegistration={onSubmit} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/^username$/i), 'new_customer');
    await user.type(screen.getByLabelText(/email address/i), 'not-an-email');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass!123');
    await user.type(screen.getByLabelText(/confirm password/i), 'DifferentPass!123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid registration and handles duplicate username error', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce(new Error('Username is already registered.'))
      .mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter>
        <RegisterForm onSubmitRegistration={onSubmit} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/^username$/i), 'dup_user');
    await user.type(screen.getByLabelText(/email address/i), 'dup@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass!123');
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass!123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/username is already registered/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });
});
