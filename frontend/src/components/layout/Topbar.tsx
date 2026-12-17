import { Menu } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import type { UserProfile } from '@/types/auth';
import { UserMenu } from './UserMenu';

interface TopbarProps {
  title: string;
  breadcrumb?: string;
  user: UserProfile;
  onOpenMobileMenu: () => void;
  onLogout: () => void;
}

export function Topbar({ title, breadcrumb, user, onOpenMobileMenu, onLogout }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          {breadcrumb && (
            <>
              <span className="hidden text-xs font-medium text-[var(--text-secondary)] md:inline">
                {breadcrumb}
              </span>
              <span className="hidden text-xs text-[var(--border-strong)] md:inline" aria-hidden="true">
                /
              </span>
            </>
          )}
          <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:text-base">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}
