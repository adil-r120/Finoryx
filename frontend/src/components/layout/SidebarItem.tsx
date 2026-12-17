import { NavLink } from 'react-router-dom';
import type { NavItemConfig } from '@/types/navigation';
import { cn } from '@/utils/classNames';

interface SidebarItemProps {
  item: NavItemConfig;
  collapsed: boolean;
  onNavigate?: () => void;
}

export function SidebarItem({ item, collapsed, onNavigate }: SidebarItemProps) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      end
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex min-h-[44px] items-center rounded-[10px] px-3 py-2 text-sm font-medium transition-colors duration-150',
          collapsed ? 'justify-center' : 'gap-3',
          isActive
            ? 'bg-[var(--bg-sidebar-active)] text-[var(--text-sidebar-active)]'
            : 'text-[var(--text-sidebar)] hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar-hover)]'
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
}
