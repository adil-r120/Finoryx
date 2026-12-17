import { Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_HOME_ROUTES } from '@/config/navigation';
import type { RegisterFormValues } from '@/validation/authSchema';

export function RegisterPage() {
  const { isAuthenticated, role, register } = useAuth();
  const navigate = useNavigate();

  if (isAuthenticated && role) {
    return <Navigate to={ROLE_HOME_ROUTES[role]} replace />;
  }

  const handleRegistration = async (values: RegisterFormValues) => {
    await register({
      username: values.username,
      email: values.email,
      password: values.password,
      confirmPassword: values.confirmPassword,
    });
    navigate('/login', { replace: true, state: { registered: true } });
  };

  return (
    <AuthLayout>
      <RegisterForm onSubmitRegistration={handleRegistration} />
    </AuthLayout>
  );
}
