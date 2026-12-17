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
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          {breadcrumb && (
            <p className="hidden text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)] sm:block">
              {breadcrumb}
            </p>
          )}
          <h1 className="truncate text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <ThemeToggle />
        <UserMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}
