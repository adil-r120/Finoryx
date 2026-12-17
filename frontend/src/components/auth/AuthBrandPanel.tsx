import { ArrowLeftRight, BarChart3, ShieldAlert } from 'lucide-react';
import { MidasCoreLogo } from '@/assets/logo/MidasCoreLogo';

const features = [
  {
    icon: ArrowLeftRight,
    title: 'Transaction Management',
    description: 'Atomic settlement, idempotency protection, and decimal precision.',
  },
  {
    icon: ShieldAlert,
    title: 'Fraud Monitoring',
    description: 'Machine-learning risk scoring in non-blocking monitoring mode.',
  },
  {
    icon: BarChart3,
    title: 'Financial Intelligence',
    description: 'Customer 360 insights, cash-flow trends, and AI-assisted summaries.',
  },
];

export function AuthBrandPanel() {
  return (
    <aside className="relative z-10 hidden flex-col justify-between overflow-hidden px-9 py-4 text-white lg:flex lg:min-h-screen lg:w-1/2 xl:px-14 xl:py-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#059669]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[#059669]/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-[460px]">
        <MidasCoreLogo inverted />
      </div>

      <div className="relative z-10 mx-auto my-auto w-full max-w-[460px] space-y-5 py-2">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold leading-[1.15] tracking-tight text-white xl:text-[36px]">
            Financial clarity.
            <br />
            <span className="bg-gradient-to-r from-[#34D399] to-[#10B981] bg-clip-text text-transparent">
              Intelligent decisions.
            </span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-300/90">
            Manage transactions, explore financial insights and monitor suspicious activity from one
            secure workspace.
          </p>
        </div>

        <ul className="space-y-2.5">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <li
                key={feature.title}
                className="flex items-start gap-3.5 rounded-xl border border-slate-700/60 bg-slate-900/65 px-3.5 py-2.5 backdrop-blur-md"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-[#34D399]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold leading-snug text-white">{feature.title}</p>
                  <p className="text-xs leading-snug text-slate-300/80">{feature.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="relative z-10 mx-auto w-full max-w-[460px] text-[11px] text-slate-400">
        MidasCore Financial Intelligence Workspace
      </p>
    </aside>
  );
}
