import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Lock, Mail, User } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Alert } from '@/components/ui/Alert';
import { registerSchema, type RegisterFormValues } from '@/validation/authSchema';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { cn } from '@/utils/classNames';

interface RegisterFormProps {
  onSubmitRegistration: (values: RegisterFormValues) => Promise<void>;
}

export function RegisterForm({ onSubmitRegistration }: RegisterFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = watch('password') ?? '';
  const confirmValue = watch('confirmPassword') ?? '';

  const requirements = [
    { label: 'At least 8 characters', met: passwordValue.length >= 8 },
    {
      label: 'Within 72-byte security limit',
      met: passwordValue.length > 0 && new TextEncoder().encode(passwordValue).length <= 72,
    },
    {
      label: 'Passwords match',
      met: passwordValue.length > 0 && passwordValue === confirmValue,
    },
  ];

  const handleFormSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await onSubmitRegistration(values);
    } catch (error) {
      setServerError(getErrorMessage(error, 'Registration failed. Please review your details.'));
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="w-full max-w-[420px]"
    >
      <div className="mb-6">
        <h2 className="text-[28px] font-bold tracking-tight text-[var(--text-primary)]">
          Create your account
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Get started with MidasCore.
        </p>
      </div>

      {serverError && (
        <Alert variant="danger" title="Registration failed" className="mb-4">
          {serverError}
        </Alert>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
        <Input
          label="Username"
          type="text"
          autoComplete="username"
          placeholder="Choose a username"
          leftIcon={<User className="h-4 w-4" />}
          helperText="3-50 characters: letters, numbers, underscores, dots, or hyphens."
          error={errors.username?.message}
          disabled={isSubmitting}
          {...register('username')}
        />

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          disabled={isSubmitting}
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.password?.message}
          disabled={isSubmitting}
          {...register('password')}
        />

        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
          disabled={isSubmitting}
          {...register('confirmPassword')}
        />

        <ul className="space-y-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-xs">
          {requirements.map((req) => (
            <li
              key={req.label}
              className={cn(
                'flex items-center gap-2',
                req.met ? 'text-[var(--status-positive)]' : 'text-[var(--text-secondary)]'
              )}
            >
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{req.label}</span>
            </li>
          ))}
        </ul>

        <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-[var(--accent-emerald)] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
