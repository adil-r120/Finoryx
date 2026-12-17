import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, User } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Alert } from '@/components/ui/Alert';
import { loginSchema, type LoginFormValues } from '@/validation/authSchema';
import { getErrorMessage } from '@/utils/getErrorMessage';

interface LoginFormProps {
  onSubmitCredentials: (values: LoginFormValues) => Promise<void>;
  sessionExpiredMessage?: string | null;
  registrationSuccessMessage?: string | null;
}

export function LoginForm({
  onSubmitCredentials,
  sessionExpiredMessage,
  registrationSuccessMessage,
}: LoginFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const handleFormSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await onSubmitCredentials(values);
    } catch (error) {
      setServerError(getErrorMessage(error, 'Sign in failed. Please check your credentials.'));
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-[410px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 p-6 shadow-[var(--shadow-card)] backdrop-blur-md sm:p-7"
    >
      <div className="mb-5">
        <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Welcome back
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Sign in to your MidasCore account.
        </p>
      </div>

      <div className="space-y-4">
        {sessionExpiredMessage && (
          <Alert variant="warning" title="Session expired">
            {sessionExpiredMessage}
          </Alert>
        )}

        {registrationSuccessMessage && (
          <Alert variant="success" title="Account created">
            {registrationSuccessMessage}
          </Alert>
        )}

        {serverError && (
          <Alert variant="danger" title="Sign in failed">
            {serverError}
          </Alert>
        )}

        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
          <Input
            label="Username or email"
            type="text"
            autoComplete="username"
            placeholder="Enter your username or email"
            leftIcon={<User className="h-4 w-4" />}
            error={errors.identifier?.message}
            disabled={isSubmitting}
            {...register('identifier')}
          />

          <PasswordInput
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.password?.message}
            disabled={isSubmitting}
            {...register('password')}
          />

          <Button type="submit" fullWidth size="lg" isLoading={isSubmitting} className="mt-2">
            Sign in
          </Button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-[var(--accent-emerald)] hover:underline"
        >
          Create account
        </Link>
      </p>
    </motion.div>
  );
}
