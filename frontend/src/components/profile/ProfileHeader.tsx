import { Badge } from '@/components/ui/Badge';
import type { UserProfile } from '@/types/auth';

export function ProfileHeader({ profile }: { profile: UserProfile }) {
  const initials = profile.username.slice(0, 2).toUpperCase();

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#059669] text-lg font-bold text-white shadow-sm">
          {initials}
        </div>
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)]">{profile.username}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{profile.email}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="info">{profile.role}</Badge>
        <Badge variant={profile.enabled ? 'success' : 'danger'}>
          {profile.enabled ? 'Active' : 'Disabled'}
        </Badge>
      </div>
    </div>
  );
}
