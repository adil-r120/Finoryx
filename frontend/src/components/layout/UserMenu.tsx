import { ChevronDown, LogOut, ShieldCheck } from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { Badge } from '@/components/ui/Badge';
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

  return (
    <Dropdown
      trigger={({ isOpen, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className="flex h-10 items-center gap-2.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#059669]/15 text-xs font-bold text-[#059669] dark:text-[#34D399]">
            {initials}
          </span>
          <div className="hidden flex-col leading-tight sm:flex">
            <span className="max-w-[130px] truncate text-xs font-semibold text-[var(--text-primary)]">
              {user.username}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              {user.role}
            </span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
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
