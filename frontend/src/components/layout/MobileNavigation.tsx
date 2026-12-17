import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogOut, X } from 'lucide-react';
import { MidasCoreLogo } from '@/assets/logo/MidasCoreLogo';
import { getFilteredNavigation } from '@/config/navigation';
import type { UserRole } from '@/types/auth';
import { SidebarItem } from './SidebarItem';

interface MobileNavigationProps {
  open: boolean;
  role: UserRole;
  privileges?: string[];
  onClose: () => void;
  onLogout: () => void;
}

export function MobileNavigation({ open, role, privileges, onClose, onLogout }: MobileNavigationProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const groups = getFilteredNavigation(role, privileges);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={prefersReducedMotion ? { opacity: 1 } : { x: '-100%' }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '-100%' }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col bg-[var(--bg-sidebar)] shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-sidebar)] px-4">
              <MidasCoreLogo />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-sidebar-muted)] hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar-hover)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
              {groups.map((group) => (
                <div key={group.id} className="space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-sidebar-muted)]">
                    {group.label}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <SidebarItem
                        key={item.id}
                        item={item}
                        collapsed={false}
                        onNavigate={onClose}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="border-t border-[var(--border-sidebar)] p-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium text-[var(--text-sidebar)] hover:bg-[var(--bg-sidebar-hover)] hover:text-[var(--text-sidebar-hover)]"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
