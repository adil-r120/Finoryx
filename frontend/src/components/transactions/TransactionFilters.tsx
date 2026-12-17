import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export interface TransactionFilterState {
  search: string;
  status: 'ALL' | 'SUCCESS' | 'REJECTED' | 'FAILED' | 'PENDING';
  direction: 'ALL' | 'INCOMING' | 'OUTGOING';
  startDate: string;
  endDate: string;
}

interface TransactionFiltersProps {
  filters: TransactionFilterState;
  showDirectionFilter: boolean;
  onChange: (next: TransactionFilterState) => void;
  onClear: () => void;
}

export function TransactionFilters({
  filters,
  showDirectionFilter,
  onChange,
  onClear,
}: TransactionFiltersProps) {
  const hasActiveFilters =
    filters.search !== '' ||
    filters.status !== 'ALL' ||
    filters.direction !== 'ALL' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  return (
    <div className="grid grid-cols-1 gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-12">
      <div
        className={
          showDirectionFilter
            ? 'min-w-0 sm:col-span-2 lg:col-span-1 2xl:col-span-3'
            : 'min-w-0 sm:col-span-2 lg:col-span-2 2xl:col-span-5'
        }
      >
        <Input
          label="Search"
          placeholder="Transaction ID or account ref"
          leftIcon={<Search className="h-4 w-4" />}
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 2xl:col-span-2">
        <label htmlFor="tx-status-filter" className="text-sm font-medium text-[var(--text-primary)]">
          Status
        </label>
        <select
          id="tx-status-filter"
          value={filters.status}
          onChange={(e) =>
            onChange({ ...filters, status: e.target.value as TransactionFilterState['status'] })
          }
          className="h-11 w-full min-w-0 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="ALL">All statuses</option>
          <option value="SUCCESS">Successful</option>
          <option value="REJECTED">Rejected</option>
          <option value="FAILED">Failed</option>
          <option value="PENDING">Pending</option>
        </select>
      </div>

      {showDirectionFilter && (
        <div className="flex min-w-0 flex-col gap-1.5 2xl:col-span-2">
          <label htmlFor="tx-dir-filter" className="text-sm font-medium text-[var(--text-primary)]">
            Direction
          </label>
          <select
            id="tx-dir-filter"
            value={filters.direction}
            onChange={(e) =>
              onChange({ ...filters, direction: e.target.value as TransactionFilterState['direction'] })
            }
            className="h-11 w-full min-w-0 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="ALL">All directions</option>
            <option value="INCOMING">Incoming</option>
            <option value="OUTGOING">Outgoing</option>
          </select>
        </div>
      )}

      <div className="min-w-0 2xl:col-span-2">
        <Input
          label="From"
          type="date"
          value={filters.startDate}
          onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
        />
      </div>

      <div className="flex min-w-0 items-end gap-2 sm:col-span-2 lg:col-span-2 2xl:col-span-3">
        <div className="min-w-0 flex-1">
          <Input
            label="To"
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
          />
        </div>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="md"
            onClick={onClear}
            aria-label="Clear filters"
            leftIcon={<X className="h-4 w-4" />}
            className="h-11 shrink-0"
          >
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
