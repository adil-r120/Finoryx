import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileInformation } from '@/components/profile/ProfileInformation';
import { ProfileSecurity } from '@/components/profile/ProfileSecurity';
import { useAuth } from '@/hooks/useAuth';
import { useProfileData } from '@/hooks/useSecurityLogs';

export function ProfilePage() {
  const { user } = useAuth();
  const profileQuery = useProfileData();

  if (!user) return null;

  const activeProfile = profileQuery.data ?? user;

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
      </div>
    </DashboardLayout>
  );
}
