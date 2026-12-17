import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { useAuth } from '@/hooks/useAuth';
import { useChangePassword } from '@/hooks/useSecurityLogs';
import { getErrorMessage } from '@/utils/getErrorMessage';
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/validation/changePasswordSchema';

export function ChangePasswordForm() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const mutation = useChangePassword();

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    if (mutation.isPending) return;
    setServerError(null);
    try {
      await mutation.mutateAsync(values);
      reset();
      await logout();
      navigate('/login', {
        replace: true,
        state: {
          passwordChanged: true,
          message: 'Password updated successfully. Please sign in with your new password.',
        },
      });
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <Alert variant="danger" title="Password update failed">
          {serverError}
        </Alert>
      )}

      <div>
        <label
          htmlFor="current-password"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Current password
        </label>
        <div className="relative">
          <input
            id="current-password"
            type={showCurrent ? 'text' : 'password'}
            autoComplete="current-password"
            disabled={mutation.isPending}
            {...register('currentPassword')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2.5 pl-3.5 pr-10 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowCurrent((s) => !s)}
            aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.currentPassword && (
          <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.currentPassword.message}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="new-password"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          New password
        </label>
        <div className="relative">
          <input
            id="new-password"
            type={showNew ? 'text' : 'password'}
            autoComplete="new-password"
            disabled={mutation.isPending}
            {...register('newPassword')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2.5 pl-3.5 pr-10 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowNew((s) => !s)}
            aria-label={showNew ? 'Hide new password' : 'Show new password'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
          8 to 72 UTF-8 bytes; must differ from your current password.
        </p>
        {errors.newPassword && (
          <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.newPassword.message}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="confirm-new-password"
          className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
        >
          Confirm new password
        </label>
        <div className="relative">
          <input
            id="confirm-new-password"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            disabled={mutation.isPending}
            {...register('confirmPassword')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2.5 pl-3.5 pr-10 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((s) => !s)}
            aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.confirmPassword.message}</p>
        )}
      </div>

      <Button
        type="submit"
        isLoading={mutation.isPending}
        leftIcon={<KeyRound className="h-4 w-4" />}
      >
        Update password
      </Button>
    </form>
  );
}
