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
        <rect
          width="36"
          height="36"
          rx="9"
          fill={inverted ? '#1E293B' : '#0F172A'}
        />
        <path
          d="M8.5 25V12.5L14.5 19.5L18 14.5L21.5 19.5L27.5 12.5V25"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8.5" cy="12.5" r="2" fill="#34D399" />
        <circle cx="18" cy="14.5" r="2" fill="#FFFFFF" />
        <circle cx="27.5" cy="12.5" r="2" fill="#34D399" />
      </svg>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'text-[17px] font-bold tracking-tight',
              inverted ? 'text-white' : 'text-[var(--text-primary)]'
            )}
          >
            Midas<span className="text-[#059669] dark:text-[#34D399]">Core</span>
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
