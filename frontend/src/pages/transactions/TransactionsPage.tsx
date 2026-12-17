import { useMemo, useState } from 'react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { ReportDownloadMenu } from '@/components/common/ReportDownloadMenu';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';
import {
  TransactionFilters,
  type TransactionFilterState,
} from '@/components/transactions/TransactionFilters';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { TransactionDetailsDrawer } from '@/components/transactions/TransactionDetailsDrawer';
import { useAuth } from '@/hooks/useAuth';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useTransactions } from '@/hooks/useTransactions';
import { transactionService } from '@/services/transactionService';
import { downloadTransactionsCsv } from '@/utils/exportTransactions';
import { downloadTransactionsPdf } from '@/utils/exportPdf';
import { formatCurrency } from '@/utils/formatCurrency';
import type { TransactionRecordDto } from '@/types/transaction';

const INITIAL_FILTERS: TransactionFilterState = {
  search: '',
  status: 'ALL',
  direction: 'ALL',
  startDate: '',
  endDate: '',
};

function filterTransactionRecords(
  list: TransactionRecordDto[],
  filters: TransactionFilterState,
  ownedAccountId: number | null
): TransactionRecordDto[] {
  const term = filters.search.trim().toLowerCase();
  return list.filter((tx) => {
    if (filters.status !== 'ALL' && tx.status !== filters.status) return false;
    if (ownedAccountId !== null && filters.direction !== 'ALL') {
      const isOutgoing = tx.sender?.id === ownedAccountId;
      if (filters.direction === 'OUTGOING' && !isOutgoing) return false;
      if (filters.direction === 'INCOMING' && isOutgoing) return false;
    }
    const dateStr = tx.createdAt.slice(0, 10);
    if (filters.startDate && dateStr < filters.startDate) return false;
    if (filters.endDate && dateStr > filters.endDate) return false;
    if (term) {
      const matchId = tx.transactionId.toLowerCase().includes(term);
      const matchSender = String(tx.sender?.id ?? '').includes(term);
      const matchRecipient = String(tx.recipient?.id ?? '').includes(term);
      if (!matchId && !matchSender && !matchRecipient) return false;
    }
    return true;
  });
}

export function TransactionsPage() {
  const { user } = useAuth();
  const { hidden } = usePrivacyMode();
  const [filters, setFilters] = useState<TransactionFilterState>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedTx, setSelectedTx] = useState<TransactionRecordDto | null>(null);
  const [reportFeedback, setReportFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const txQuery = useTransactions(0, 100);
  const ownedAccountId = user?.role === 'CUSTOMER' ? user.financialAccountId : null;

  const filtered = useMemo(
    () => filterTransactionRecords(txQuery.data ?? [], filters, ownedAccountId),
    [txQuery.data, filters, ownedAccountId]
  );

  const summary = useMemo(() => {
    let settledCount = 0;
    let settledVolume = 0;
    for (const tx of filtered) {
      if (tx.status === 'SUCCESS') {
        settledCount += 1;
        settledVolume += Number(tx.amount ?? 0);
      }
    }
    return {
      total: filtered.length,
      settledCount,
      settledVolume,
    };
  }, [filtered]);

  const loadAllMatchingForExport = async (): Promise<TransactionRecordDto[]> => {
    if (user?.role !== 'ADMIN') {
      return filtered;
    }
    const seen = new Set<string>();
    const combined: TransactionRecordDto[] = [];
    const pageLimit = 25; // up to 5000 rows (25 * 200)
    for (let p = 0; p < pageLimit; p++) {
      const batch = await transactionService.getAdminTransactionHistory(p, 200);
      for (const tx of batch) {
        if (!seen.has(tx.transactionId)) {
          seen.add(tx.transactionId);
          combined.push(tx);
        }
      }
      if (batch.length < 200) break;
    }
    return filterTransactionRecords(combined, filters, ownedAccountId);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleFiltersChange = (next: TransactionFilterState) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <DashboardLayout title="Transactions" breadcrumb="Transaction History">
      <PageHeader
        title="Transaction History"
        description={
          user?.role === 'ADMIN'
            ? 'Authorized platform-wide transaction records.'
            : 'View, filter, and export your settled and attempted transfers.'
        }
        actions={
          <ReportDownloadMenu
            label={`Download Report (${filtered.length})`}
            disabled={filtered.length === 0}
            privacyHidden={hidden}
            onFeedback={setReportFeedback}
            onDownloadCsv={async () => {
              const records = await loadAllMatchingForExport();
              const dateTag = filters.startDate && filters.endDate
                ? `${filters.startDate}_${filters.endDate}`
                : new Date().toISOString().slice(0, 10);
              downloadTransactionsCsv(records, ownedAccountId, `MidasCore_Transactions_${dateTag}.csv`);
            }}
            onDownloadPdf={async () => {
              const records = await loadAllMatchingForExport();
              const periodLabel = filters.startDate && filters.endDate
                ? `${filters.startDate} to ${filters.endDate}`
                : 'All Available Records';
              const dateTag = filters.startDate && filters.endDate
                ? `${filters.startDate}_${filters.endDate}`
                : new Date().toISOString().slice(0, 10);
              await downloadTransactionsPdf(
                records,
                ownedAccountId,
                periodLabel,
                `MidasCore_Transactions_${dateTag}.pdf`
              );
            }}
          />
        }
      />

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Matching Records
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {summary.total}
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Successful Transfers
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--status-positive)]">
              {summary.settledCount}
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Settled Volume
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {formatCurrency(summary.settledVolume, hidden)}
            </p>
          </div>
        </div>
        {hidden && (
          <Alert variant="info" title="Privacy Mode Active">
            Financial values are currently masked. Reveal amounts before downloading PDF or CSV reports.
          </Alert>
        )}
        {reportFeedback && (
          <Alert variant={reportFeedback.type === 'success' ? 'success' : 'danger'} title={reportFeedback.message}>
            {reportFeedback.type === 'success' ? 'Check your browser downloads folder.' : 'Please try again.'}
          </Alert>
        )}
        <TransactionFilters
          filters={filters}
          showDirectionFilter={ownedAccountId !== null}
          onChange={handleFiltersChange}
          onClear={() => handleFiltersChange(INITIAL_FILTERS)}
        />

        <Card
          title="Transaction Ledger"
          description={`Showing ${pageItems.length} of ${filtered.length} matching records`}
        >
          {txQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : txQuery.isError ? (
            <Alert variant="danger" title="Unable to load transactions">
              <div className="mt-2">
                <Button size="sm" variant="outline" onClick={() => void txQuery.refetch()}>
                  Retry
                </Button>
              </div>
            </Alert>
          ) : pageItems.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No matching transactions
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Adjust your search or date filters to see more results.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <TransactionTable
                transactions={pageItems}
                ownedAccountId={ownedAccountId}
                hidden={hidden}
                onSelect={setSelectedTx}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-secondary)]">
                <div className="flex items-center gap-2">
                  <label htmlFor="tx-page-size">Rows per page:</label>
                  <select
                    id="tx-page-size"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[var(--text-primary)]"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span>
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
              </div>
            </div>
          )}
        </Card>
      </div>

      <TransactionDetailsDrawer
        transaction={selectedTx}
        ownedAccountId={ownedAccountId}
        hidden={hidden}
        onClose={() => setSelectedTx(null)}
      />
    </DashboardLayout>
  );
}
