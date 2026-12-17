import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

const COMPACT_SIDEBAR_KEY = 'midascore-sidebar-compact';

function getInitialSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(COMPACT_SIDEBAR_KEY) === 'true';
  } catch {
    return false;
  }
}

interface DashboardLayoutProps {
  title: string;
  breadcrumb?: string;
  children: ReactNode;
}

export function DashboardLayout({ title, breadcrumb, children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(getInitialSidebarCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onPrefChange = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setSidebarCollapsed(custom.detail);
      }
    };
    window.addEventListener('midascore-sidebar-pref', onPrefChange);
    return () => window.removeEventListener('midascore-sidebar-pref', onPrefChange);
  }, []);

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-app)]">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Sidebar
        role={user.role}
        privileges={user.privileges}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onLogout={handleLogout}
      />

      <MobileNavigation
        open={mobileMenuOpen}
        role={user.role}
        privileges={user.privileges}
        onClose={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title}
          breadcrumb={breadcrumb}
          user={user}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
        />

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
