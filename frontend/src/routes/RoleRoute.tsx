import { Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types/auth';
import { UnauthorizedPage } from '@/pages/errors/UnauthorizedPage';

interface RoleRouteProps {
  allowedRoles: UserRole[];
}

export function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { role } = useAuth();

  if (!role || !allowedRoles.includes(role)) {
    return <UnauthorizedPage />;
  }

  return <Outlet />;
}
