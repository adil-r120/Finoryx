import { Card } from '@/components/ui/Card';
import { maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import type { UserProfile } from '@/types/auth';

export function ProfileInformation({ profile }: { profile: UserProfile }) {
  return (
    <Card
      title="Profile Information"
      description="Verified identity details associated with your active session"
    >
      <dl className="divide-y divide-[var(--border-subtle)] text-sm">
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-[var(--text-secondary)]">Username</dt>
          <dd className="font-semibold text-[var(--text-primary)]">{profile.username}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-[var(--text-secondary)]">Registered Email</dt>
          <dd className="font-medium text-[var(--text-primary)]">{profile.email}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-[var(--text-secondary)]">Role</dt>
          <dd className="font-semibold text-[var(--text-primary)]">{profile.role}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-[var(--text-secondary)]">Linked Financial Account</dt>
          <dd className="tabular-nums font-medium text-[var(--text-primary)]">
            {profile.financialAccountId
              ? maskAccountReference(profile.financialAccountId)
              : 'Not applicable'}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-[var(--text-secondary)]">Account Created</dt>
          <dd className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
            {formatDateTime(profile.createdAt)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-[var(--text-secondary)]">Last Successful Sign-in</dt>
          <dd className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
            {profile.lastLoginAt ? formatDateTime(profile.lastLoginAt) : 'Current session'}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
