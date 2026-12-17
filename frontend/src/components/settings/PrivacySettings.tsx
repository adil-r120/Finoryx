import { Eye, EyeOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';

export function PrivacySettings() {
  const { hidden, togglePrivacy } = usePrivacyMode();

  return (
    <Card
      title="Financial Privacy"
      description="Control how balances, analytics totals, and Finoryx AI responses are displayed"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {hidden ? (
            <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
          ) : (
            <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
          )}
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Hide financial values by default
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Masks account balances, dashboard KPIs, and Finoryx AI financial responses until
              explicitly revealed.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hidden}
          aria-label="Toggle privacy mode"
          onClick={togglePrivacy}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            hidden ? 'bg-[#059669]' : 'bg-[var(--border-subtle)]'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              hidden ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </Card>
  );
}
