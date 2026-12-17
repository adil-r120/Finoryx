import { cn } from '@/utils/classNames';

interface MidasCoreLogoProps {
  collapsed?: boolean;
  inverted?: boolean;
  className?: string;
}

export function MidasCoreLogo({ collapsed = false, inverted = false, className }: MidasCoreLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="finoryxBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={inverted ? '#1E293B' : '#0F172A'} />
            <stop offset="100%" stopColor="#050A14" />
          </linearGradient>
          <radialGradient id="finoryxGlow" cx="24" cy="12" r="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="finoryxArc1" x1="9" y1="9.5" x2="23" y2="26.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id="finoryxArc2" x1="15.5" y1="16.5" x2="25" y2="26.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D1FAE5" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>
        <rect
          x="0.5"
          y="0.5"
          width="35"
          height="35"
          rx="9.5"
          fill="url(#finoryxBg)"
          stroke="#34D399"
          strokeOpacity="0.24"
        />
        <rect width="36" height="36" rx="10" fill="url(#finoryxGlow)" />
        <path
          d="M9 26.5C9 15.8 14.5 9.5 23 9.5C23.5 9.5 23.7 10.1 23.4 10.5L21.3 13.7C16.2 13.8 13.6 18 13.6 26.5H9Z"
          fill="url(#finoryxArc1)"
        />
        <path
          d="M16 26.5C16 20.2 19.2 16.8 25.2 16.8C25.7 16.8 25.9 17.4 25.6 17.8L23.6 20.8C20.5 20.9 19.7 22.8 19.7 26.5H16Z"
          fill="url(#finoryxArc2)"
        />
        <circle cx="26.2" cy="11.6" r="3.8" fill="#34D399" fillOpacity="0.24" />
        <circle cx="26.2" cy="11.6" r="2.1" fill="#FFFFFF" />
      </svg>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'text-[17px] font-bold tracking-tight',
              inverted ? 'text-white' : 'text-[var(--text-primary)]'
            )}
          >
            Fin<span className="text-[#059669] dark:text-[#34D399]">oryx</span>
          </span>
          <span
            className={cn(
              'mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em]',
              inverted ? 'text-slate-400' : 'text-[var(--text-secondary)]'
            )}
          >
            Financial Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
