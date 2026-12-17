import { useState } from 'react';
import { Monitor, Moon, PanelLeftClose, Sun } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useTheme } from '@/hooks/useTheme';
import type { ThemeMode } from '@/types/api';

const COMPACT_SIDEBAR_KEY = 'midascore-sidebar-compact';

export function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const [compactSidebar, setCompactSidebar] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COMPACT_SIDEBAR_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCompact = () => {
    const next = !compactSidebar;
    setCompactSidebar(next);
    try {
      localStorage.setItem(COMPACT_SIDEBAR_KEY, String(next));
      window.dispatchEvent(new CustomEvent('midascore-sidebar-pref', { detail: next }));
    } catch {
      // Ignore storage errors
    }
  };

  const options: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <Card
      title="Appearance"
      description="Choose your display theme and navigation layout preference"
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Theme Mode
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {options.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  aria-pressed={active}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-[#059669] bg-[#059669]/12 text-[#059669]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-start gap-3">
            <PanelLeftClose
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">Compact sidebar</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Start desktop navigation collapsed to icons by default.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={compactSidebar}
            aria-label="Toggle compact sidebar"
            onClick={handleToggleCompact}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              compactSidebar ? 'bg-[#059669]' : 'bg-[var(--border-subtle)]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                compactSidebar ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </Card>
  );
}
