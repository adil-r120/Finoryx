import type { ReactNode } from 'react';
import { MidasCoreLogo } from '@/assets/logo/MidasCoreLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { AuthBrandPanel } from '@/components/auth/AuthBrandPanel';
import { AuthFlowIllustration } from '@/assets/illustrations/AuthFlowIllustration';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[var(--bg-app)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/2 border-r border-slate-800/80 bg-gradient-to-br from-[#070D19] via-[#0B1324] to-[#071923] lg:block"
      />

      <AuthFlowIllustration />

      <AuthBrandPanel />

      <main className="relative z-10 flex w-full flex-col justify-between bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.10),transparent_55%)] px-5 py-4 sm:px-8 lg:w-1/2 lg:px-10">
        <div className="flex items-center justify-between pr-0.5">
          <div className="lg:hidden">
            <MidasCoreLogo />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 items-center justify-center py-2">
          {children}
        </div>

        <p className="text-center text-xs text-[var(--text-secondary)] lg:hidden">
          MidasCore Financial Intelligence
        </p>
      </main>
    </div>
  );
}
