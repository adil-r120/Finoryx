import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { MidasCoreLogo } from '@/assets/logo/MidasCoreLogo';
import { getFilteredNavigation } from '@/config/navigation';
import type { UserRole } from '@/types/auth';
import { SidebarItem } from './SidebarItem';
import { cn } from '@/utils/classNames';

interface SidebarProps {
  role: UserRole;
  privileges?: string[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onLogout: () => void;
}

export function Sidebar({ role, privileges, collapsed, onToggleCollapse, onLogout }: SidebarProps) {
  const groups = getFilteredNavigation(role, privileges);

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        'hidden h-screen shrink-0 flex-col border-r border-[var(--border-sidebar)] bg-[var(--bg-sidebar)] transition-[width] duration-200 lg:sticky lg:top-0 lg:flex',
        collapsed ? 'w-[72px]' : 'w-[240px]'
      )}
    >
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-[var(--border-sidebar)] px-4',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <MidasCoreLogo collapsed={collapsed} />
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-sidebar-muted)] transition-colors hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar-hover)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="flex shrink-0 justify-center border-b border-[var(--border-sidebar)] py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-sidebar-muted)] transition-colors hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar-hover)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <nav className="sidebar-scroll flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.id} className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-sidebar-muted)]">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <SidebarItem key={item.id} item={item} collapsed={collapsed} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-[var(--border-sidebar)] p-3">
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Sign out' : undefined}
          className={cn(
            'flex min-h-[42px] w-full items-center rounded-[10px] px-3 py-2 text-sm font-medium text-[var(--text-sidebar)] transition-colors hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar-hover)]',
            collapsed ? 'justify-center' : 'gap-3'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
