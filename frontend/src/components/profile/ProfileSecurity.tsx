import { LogOut, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm';
import { useAuth } from '@/hooks/useAuth';

export function ProfileSecurity() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <Card
      title="Security & Password"
      description="Updating your password invalidates existing sessions and requires signing in again"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
            <span>Authenticated via in-memory Bearer JWT</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleSignOut()}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
          >
            Sign out
          </Button>
        </div>

        <ChangePasswordForm />
      </div>
    </Card>
  );
}
