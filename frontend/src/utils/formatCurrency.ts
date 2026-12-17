const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const MASKED_AMOUNT = '₹••••••';

export function formatCurrency(amount: number | string | null | undefined, hidden = false): string {
  if (hidden) {
    return MASKED_AMOUNT;
  }
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (numeric === null || numeric === undefined || Number.isNaN(numeric) || !Number.isFinite(numeric)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(numeric);
}

export function formatSignedCurrency(
  amount: number | string | null | undefined,
  direction: 'INCOMING' | 'OUTGOING',
  hidden = false
): string {
  if (hidden) {
    return MASKED_AMOUNT;
  }
  const formatted = formatCurrency(amount, false);
  return direction === 'INCOMING' ? `+${formatted}` : `-${formatted}`;
}

export function maskAccountReference(accountId: number | null | undefined): string {
  if (accountId === null || accountId === undefined) {
    return 'Not assigned';
  }
  const padded = String(accountId).padStart(4, '0');
  return `MC-••••-${padded.slice(-4)}`;
}
