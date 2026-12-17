import { ArrowLeftRight, BarChart3, ShieldAlert } from 'lucide-react';
import { MidasCoreLogo } from '@/assets/logo/MidasCoreLogo';
import { AuthFlowIllustration } from '@/assets/illustrations/AuthFlowIllustration';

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
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0F172A] px-10 py-8 text-white lg:flex lg:w-1/2 xl:px-14 xl:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#059669]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-64 w-64 rounded-full bg-[#059669]/15 blur-3xl"
      />

      <div className="relative z-10">
        <MidasCoreLogo inverted />
      </div>

      <div className="relative z-10 my-auto space-y-5 py-4">
        <div className="space-y-2.5">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-[34px]">
            Financial clarity.
            <br />
            <span className="text-[#34D399]">Intelligent decisions.</span>
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Manage transactions, explore financial insights and monitor suspicious activity from one
            secure workspace.
          </p>
        </div>

        <AuthFlowIllustration />

        <ul className="space-y-2.5 pt-1">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <li key={feature.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#059669]/20 text-[#34D399]">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{feature.title}</p>
                  <p className="text-xs text-slate-400">{feature.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="relative z-10 text-xs text-slate-400">
        MidasCore Financial Intelligence Workspace
      </p>
    </aside>
  );
}
