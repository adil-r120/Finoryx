import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface UserFiltersProps {
  search: string;
  role: string;
  status: 'ALL' | 'ACTIVE' | 'DISABLED';
  sortBy: string;
  size: number;
  isRefreshing: boolean;
  onSearchChange: (value: string) => void;
  onRoleChange: (value: string) => void;
  onStatusChange: (value: 'ALL' | 'ACTIVE' | 'DISABLED') => void;
  onSortChange: (value: string) => void;
  onSizeChange: (size: number) => void;
  onReset: () => void;
  onRefresh: () => void;
}

export function UserFilters({
  search,
  role,
  status,
  sortBy,
  size,
  isRefreshing,
  onSearchChange,
  onRoleChange,
  onStatusChange,
  onSortChange,
  onSizeChange,
  onReset,
  onRefresh,
}: UserFiltersProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="admin-user-search"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Search
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <input
              id="admin-user-search"
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Username or email..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 pl-8 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#059669] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-user-role"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Role
          </label>
          <select
            id="admin-user-role"
            value={role}
            onChange={(e) => onRoleChange(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          >
            <option value="ALL">All roles</option>
            <option value="CUSTOMER">Customer</option>
            <option value="ANALYST">Analyst</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="admin-user-status"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Status
          </label>
          <select
            id="admin-user-status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as 'ALL' | 'ACTIVE' | 'DISABLED')}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DISABLED">Disabled</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="admin-user-sort"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Sort by
          </label>
          <select
            id="admin-user-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          >
            <option value="id">User reference</option>
            <option value="username">Username</option>
            <option value="role">Role</option>
            <option value="createdAt">Registration date</option>
            <option value="lastLoginAt">Last login</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="admin-user-size"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Rows
          </label>
          <select
            id="admin-user-size"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={isRefreshing}
          onClick={onRefresh}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>
    </div>
  );
}
