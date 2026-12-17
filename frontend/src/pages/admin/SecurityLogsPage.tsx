import { useState } from 'react';
import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { SecuritySummaryCards } from '@/components/security/SecuritySummaryCards';
import { LoginActivityChart } from '@/components/security/LoginActivityChart';
import { SecurityEventTable } from '@/components/security/SecurityEventTable';
import { SecurityEventDrawer } from '@/components/security/SecurityEventDrawer';
import { useSecurityLogs, useSecurityLogsSummary } from '@/hooks/useSecurityLogs';
import type { SecurityAuditDto } from '@/types/security';

export function SecurityLogsPage() {
  const [eventType, setEventType] = useState('ALL');
  const [outcome, setOutcome] = useState('ALL');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [inspectedEvent, setInspectedEvent] = useState<SecurityAuditDto | null>(null);

  const summaryQuery = useSecurityLogsSummary(startDate || undefined, endDate || undefined);
  const logsQuery = useSecurityLogs({
    page,
    size: 20,
    eventType,
    outcome,
    search,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const handleReset = () => {
    setEventType('ALL');
    setOutcome('ALL');
    setSearch('');
    setStartDate('');
    setEndDate('');
    setPage(0);
  };

  const handleRefresh = () => {
    void summaryQuery.refetch();
    void logsQuery.refetch();
  };

  return (
    <DashboardLayout title="Security Activity" breadcrumb="Administration">
      <DashboardHeader
        greeting="Security Activity"
        subtitle="Immutable authentication, authorization, and account status audit trail."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={logsQuery.isFetching || summaryQuery.isFetching}
            onClick={handleRefresh}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        }
      />

      <div className="space-y-6">
        <SecuritySummaryCards
          summary={summaryQuery.data}
          isLoading={summaryQuery.isLoading}
          isError={summaryQuery.isError}
        />

        <LoginActivityChart summary={summaryQuery.data} isLoading={summaryQuery.isLoading} />

        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label
                htmlFor="sec-search"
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
                  id="sec-search"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Username or reason..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 pl-8 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#059669] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-event-type"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Event Type
              </label>
              <select
                id="sec-event-type"
                value={eventType}
                onChange={(e) => {
                  setEventType(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
              >
                <option value="ALL">All events</option>
                <option value="LOGIN_SUCCESS">Successful sign-in</option>
                <option value="LOGIN_FAILED">Failed sign-in</option>
                <option value="ACCESS_DENIED">Access denied</option>
                <option value="ACCOUNT_ACTIVATED">Account activated</option>
                <option value="ACCOUNT_DEACTIVATED">Account deactivated</option>
                <option value="PASSWORD_CHANGED">Password changed</option>
                <option value="LOGOUT">Signed out</option>
                <option value="REGISTER">Account registered</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sec-outcome"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Outcome
              </label>
              <select
                id="sec-outcome"
                value={outcome}
                onChange={(e) => {
                  setOutcome(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
              >
                <option value="ALL">All outcomes</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILURE">Failure</option>
                <option value="DENIED">Denied</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sec-start-date"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                From Date
              </label>
              <input
                id="sec-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sec-end-date"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                To Date
              </label>
              <input
                id="sec-end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[#059669] focus:outline-none"
              />
            </div>
          </div>

          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear filters
          </Button>
        </div>

        {logsQuery.isError ? (
          <Alert variant="danger" title="Unable to load security audit logs">
            Please verify administrator permissions and try refreshing.
          </Alert>
        ) : (
          <Card
            title="Security Audit Log"
            description={`${logsQuery.data?.totalElements ?? 0} matching events`}
          >
            <SecurityEventTable
              events={logsQuery.data?.content ?? []}
              isLoading={logsQuery.isLoading}
              page={logsQuery.data?.number ?? 0}
              totalPages={logsQuery.data?.totalPages ?? 1}
              totalElements={logsQuery.data?.totalElements ?? 0}
              onPageChange={setPage}
              onInspect={setInspectedEvent}
            />
          </Card>
        )}
      </div>

      <SecurityEventDrawer event={inspectedEvent} onClose={() => setInspectedEvent(null)} />
    </DashboardLayout>
  );
}
