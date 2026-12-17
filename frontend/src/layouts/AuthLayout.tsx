import type { ReactNode } from 'react';
import { MidasCoreLogo } from '@/assets/logo/MidasCoreLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AuthBrandPanel } from '@/components/auth/AuthBrandPanel';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-app)]">
      <AuthBrandPanel />

      <main className="relative flex w-full flex-col justify-between px-5 py-5 sm:px-8 lg:w-1/2 lg:px-10">
        <div className="flex items-center justify-between pr-0.5">
          <div className="lg:hidden">
            <MidasCoreLogo />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 items-center justify-center py-4">
          {children}
        </div>

        <p className="text-center text-xs text-[var(--text-secondary)] lg:hidden">
          MidasCore Financial Intelligence
        </p>
      </main>
    </div>
  );
}
