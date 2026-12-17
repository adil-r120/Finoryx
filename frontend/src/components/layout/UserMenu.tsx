import { Eye, EyeOff, LogOut, Settings, ShieldCheck, User, UserCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Dropdown } from '@/components/ui/Dropdown';
import { Badge } from '@/components/ui/Badge';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import type { UserProfile } from '@/types/auth';

interface UserMenuProps {
  user: UserProfile;
  onLogout: () => void;
}

function getInitials(username: string): string {
  const cleaned = username.trim();
  if (!cleaned) return 'MC';
  const parts = cleaned.split(/[._\-\s]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const initials = getInitials(user.username);
  const { hidden, togglePrivacy } = usePrivacyMode();

  return (
    <Dropdown
      trigger={({ isOpen, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={`${user.username} account menu`}
          title={user.username}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm transition-colors hover:border-[var(--accent-emerald)]/40 hover:bg-[var(--bg-elevated)]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#059669]/15 text-xs font-bold text-[#059669] dark:text-[#34D399]">
            {initials}
          </span>
        </button>
      )}
    >
      {(close) => (
        <div role="menu" className="space-y-1 p-1">
          <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{user.username}</p>
            <p className="truncate text-xs text-[var(--text-secondary)]">{user.email}</p>
            <div className="mt-2">
              <Badge variant="info">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {user.role}
              </Badge>
            </div>
          </div>

          {user.role === 'CUSTOMER' && (
            <Link
              to="/account"
              role="menuitem"
              onClick={close}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
            >
              <UserCircle2 className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
              <span>My Account</span>
            </Link>
          )}

          <Link
            to="/profile"
            role="menuitem"
            onClick={close}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            <User className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            <span>Profile</span>
          </Link>

          <Link
            to="/settings"
            role="menuitem"
            onClick={close}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            <Settings className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            <span>Settings</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              togglePrivacy();
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            {hidden ? (
              <Eye className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            ) : (
              <EyeOff className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            <span>{hidden ? 'Reveal Amounts' : 'Hide Amounts'}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onLogout();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger-soft)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </Dropdown>
  );
}
