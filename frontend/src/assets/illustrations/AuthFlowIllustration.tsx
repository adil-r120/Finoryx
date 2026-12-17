import { motion, useReducedMotion } from 'motion/react';

export function AuthFlowIllustration() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative w-full max-w-[380px] rounded-xl border border-slate-700/60 bg-slate-900/70 p-4 shadow-xl">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium text-slate-300">Transaction &amp; Risk Pipeline</span>
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Real-time Ledger
        </span>
      </div>

      <svg
        viewBox="0 0 360 105"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="midasFlowGrad" x1="0" y1="0" x2="360" y2="105" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d="M16 90 H344" stroke="#1E293B" strokeWidth="1" />
        <path d="M16 58 H344" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />
        <path d="M16 26 H344" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 4" />

        <path
          d="M20 82 L86 64 L150 70 L216 38 L280 46 L340 20 L340 90 L20 90 Z"
          fill="url(#midasFlowGrad)"
        />

        <motion.path
          d="M20 82 L86 64 L150 70 L216 38 L280 46 L340 20"
          stroke="#34D399"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? false : { pathLength: 0.2, opacity: 0.7 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />

        {[
          { cx: 20, cy: 82 },
          { cx: 86, cy: 64 },
          { cx: 150, cy: 70 },
          { cx: 216, cy: 38 },
          { cx: 280, cy: 46 },
          { cx: 340, cy: 20 },
        ].map((node) => (
          <circle
            key={`${node.cx}-${node.cy}`}
            cx={node.cx}
            cy={node.cy}
            r="4.5"
            fill="#0F172A"
            stroke="#34D399"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}
