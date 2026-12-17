import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileInformation } from '@/components/profile/ProfileInformation';
import { ProfileSecurity } from '@/components/profile/ProfileSecurity';
import { useAuth } from '@/hooks/useAuth';
import { useProfileData } from '@/hooks/useSecurityLogs';
import { ROLE_PRIVILEGES_BY_ROLE, ROLE_PRIVILEGE_LABELS } from '@/types/auth';

export function ProfilePage() {
  const { user } = useAuth();
  const profileQuery = useProfileData();

  if (!user) return null;

  const activeProfile = profileQuery.data ?? user;
  const privileges = activeProfile.privileges ?? ROLE_PRIVILEGES_BY_ROLE[activeProfile.role] ?? [];

  return (
    <DashboardLayout title="Profile" breadcrumb="Account">
      <DashboardHeader
        greeting="My Profile"
        subtitle="Manage your verified account details and authentication security."
      />

      <div className="space-y-6">
        {profileQuery.isError && (
          <Alert variant="warning" title="Using cached session profile">
            Unable to refresh profile from the server right now.
          </Alert>
        )}

        {profileQuery.isLoading && !profileQuery.data ? (
          <Skeleton className="h-24 w-full rounded-2xl" />
        ) : (
          <ProfileHeader profile={activeProfile} />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ProfileInformation profile={activeProfile} />
          </div>
          <div className="lg:col-span-6">
            <ProfileSecurity />
          </div>
        </div>

        <Card
          title="Role Privileges"
          description={`Permissions granted to your ${activeProfile.role} role`}
          actions={
            <Badge variant="info">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {activeProfile.role}
            </Badge>
          }
        >
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {privileges.map((priv) => (
              <li
                key={priv}
                className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3 py-2 text-xs"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {ROLE_PRIVILEGE_LABELS[priv] ?? priv}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--text-secondary)]">{priv}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </DashboardLayout>
  );
}
