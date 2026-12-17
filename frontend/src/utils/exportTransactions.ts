import type { TransactionRecordDto } from '@/types/transaction';
import { maskAccountReference } from './formatCurrency';

function escapeCsvCell(raw: string): string {
  // Neutralize spreadsheet formula prefixes (=, +, -, @, tab, CR)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildTransactionsCsv(
  records: TransactionRecordDto[],
  ownedAccountId: number | null
): string {
  const headers = [
    'Transaction ID',
    'Date (UTC)',
    'Direction',
    'Sender Reference',
    'Recipient Reference',
    'Amount (INR)',
    'Incentive (INR)',
    'Status',
  ];

  const rows = records.map((tx) => {
    const direction =
      ownedAccountId !== null && tx.sender?.id === ownedAccountId
        ? 'Outgoing'
        : ownedAccountId !== null && tx.recipient?.id === ownedAccountId
          ? 'Incoming'
          : 'Transfer';

    return [
      escapeCsvCell(tx.transactionId),
      escapeCsvCell(tx.createdAt),
      escapeCsvCell(direction),
      escapeCsvCell(maskAccountReference(tx.sender?.id)),
      escapeCsvCell(maskAccountReference(tx.recipient?.id)),
      escapeCsvCell(Number(tx.amount).toFixed(2)),
      escapeCsvCell(Number(tx.incentive ?? 0).toFixed(2)),
      escapeCsvCell(tx.status),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\r\n');
}

export function downloadTransactionsCsv(
  records: TransactionRecordDto[],
  ownedAccountId: number | null,
  filename?: string
): void {
  const csv = buildTransactionsCsv(records, ownedAccountId);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const monthTag = new Date().toISOString().slice(0, 7);
  const safeName = (filename ?? `transactions-${monthTag}.csv`).replace(/[^a-zA-Z0-9._-]/g, '_');
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', safeName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
