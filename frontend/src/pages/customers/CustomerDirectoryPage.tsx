import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, X } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';
import { analyticsService } from '@/services/analyticsService';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';

export function CustomerDirectoryPage() {
  const { hidden } = usePrivacyMode();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const usersQuery = useQuery({
    queryKey: ['admin-directory-users'],
    queryFn: () => analyticsService.getDirectoryUsers(),
  });
  const topQuery = useQuery({
    queryKey: ['admin-directory-top'],
    queryFn: () => analyticsService.getTopCustomers(undefined, undefined, 100, 'TOTAL_SENT'),
  });

  const activityById = useMemo(() => {
    const map = new Map<number, { txCount: number; totalSent: number; totalReceived: number }>();
    for (const c of topQuery.data?.customers ?? []) {
      map.set(c.customerId, {
        txCount: c.transactionCount,
        totalSent: c.totalSent,
        totalReceived: c.totalReceived,
      });
    }
    return map;
  }, [topQuery.data]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (usersQuery.data ?? []).filter((u) => {
      if (!term) return true;
      return (
        maskAccountReference(u.id).toLowerCase().includes(term) ||
        String(u.id).includes(term) ||
        u.name.toLowerCase().includes(term)
      );
    });
  }, [usersQuery.data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const summary = useMemo(() => {
    let totalBalance = 0;
    let activeCount = 0;
    for (const u of filtered) {
      totalBalance += Number(u.balance ?? 0);
      if ((activityById.get(u.id)?.txCount ?? 0) > 0) {
        activeCount += 1;
      }
    }
    return { total: filtered.length, totalBalance, activeCount };
  }, [filtered, activityById]);

  return (
    <DashboardLayout title="Customer 360" breadcrumb="Customer Directory">
      <DashboardHeader
        greeting="Customer Directory"
        subtitle="Select a financial account to inspect its Customer 360 profile."
      />

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Matching Accounts
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {summary.total}
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Active in Period
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--status-positive)]">
              {summary.activeCount}
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Aggregate Balance
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {formatCurrency(summary.totalBalance, hidden)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="min-w-0 flex-1 sm:max-w-md">
            <Input
              label="Search Customer Reference"
              placeholder="Account ref (e.g. MC-••••-0001) or name"
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {search.trim() !== '' && (
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              leftIcon={<X className="h-4 w-4" />}
              className="h-11 shrink-0"
            >
              Clear
            </Button>
          )}
        </div>

        <Card title="Financial Accounts" description={`${filtered.length} matching accounts`}>
          {usersQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : usersQuery.isError ? (
            <Alert variant="danger" title="Unable to load customer directory">
              Please try again.
            </Alert>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
              No matching customer accounts found.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      <th className="pb-3 pr-4">Account Reference</th>
                      <th className="pb-3 pr-4">Account Name</th>
                      <th className="pb-3 pr-4 text-right">Current Balance</th>
                      <th className="pb-3 pr-4 text-right">Recent Txns</th>
                      <th className="pb-3 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {items.map((u) => {
                      const stats = activityById.get(u.id);
                      return (
                        <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/50">
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-[var(--text-primary)]">
                            {maskAccountReference(u.id)}
                          </td>
                          <td className="py-3 pr-4 text-[var(--text-primary)]">{u.name}</td>
                          <td className="tabular-nums py-3 pr-4 text-right font-semibold text-[var(--text-primary)]">
                            {formatCurrency(u.balance, hidden)}
                          </td>
                          <td className="tabular-nums py-3 pr-4 text-right text-[var(--text-secondary)]">
                            {stats?.txCount ?? 0}
                          </td>
                          <td className="py-3 text-right">
                            <Link
                              to={`/customers/${u.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-emerald)] transition-colors hover:border-[var(--accent-emerald)]/40 hover:bg-[var(--accent-emerald-soft)]"
                            >
                              <span>View 360</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    Page {safePage} of {totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
