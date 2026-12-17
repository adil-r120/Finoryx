import { motion, useReducedMotion } from 'motion/react';

export function AuthFlowIllustration() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden text-slate-400/20 dark:text-slate-700/45"
    >
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="midasFlowBgGrad" x1="0" y1="160" x2="0" y2="720" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#059669" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="midasLineGrad" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#10B981" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.32" />
          </linearGradient>
        </defs>

        <path d="M0 180 H1440" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
        <path d="M0 320 H1440" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
        <path d="M0 460 H1440" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
        <path d="M0 600 H1440" stroke="currentColor" strokeWidth="1" />

        <path
          d="M-20 620 L180 515 L370 550 L580 365 L760 415 L980 275 L1210 320 L1460 155 L1460 720 L-20 720 Z"
          fill="url(#midasFlowBgGrad)"
        />

        <motion.path
          d="M-20 620 L180 515 L370 550 L580 365 L760 415 L980 275 L1210 320 L1460 155"
          stroke="url(#midasLineGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? false : { pathLength: 0.15, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />

        {[
          { cx: 180, cy: 515 },
          { cx: 370, cy: 550 },
          { cx: 580, cy: 365 },
          { cx: 760, cy: 415 },
          { cx: 980, cy: 275 },
          { cx: 1210, cy: 320 },
        ].map((node) => (
          <g key={`${node.cx}-${node.cy}`}>
            <circle cx={node.cx} cy={node.cy} r="10" fill="#10B981" fillOpacity="0.14" />
            <circle
              cx={node.cx}
              cy={node.cy}
              r="4.5"
              fill="#0F172A"
              stroke="#34D399"
              strokeOpacity="0.65"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
