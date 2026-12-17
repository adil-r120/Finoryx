import type { DatePreset, DateRangeSelection } from '@/types/account';

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function resolveDatePreset(preset: DatePreset): DateRangeSelection {
  const today = new Date();

  if (preset === '7d') {
    const start = new Date(today);
    start.setDate(today.getDate() - 6);
    return { preset, startDate: toIsoDate(start), endDate: toIsoDate(today), label: 'Last 7 days' };
  }

  if (preset === 'this_month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { preset, startDate: toIsoDate(start), endDate: toIsoDate(today), label: 'This month' };
  }

  if (preset === 'last_month') {
    const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const end = new Date(today.getFullYear(), today.getMonth(), 0);
    return { preset, startDate: toIsoDate(start), endDate: toIsoDate(end), label: 'Last month' };
  }

  const start = new Date(today);
  start.setDate(today.getDate() - 29);
  return { preset: '30d', startDate: toIsoDate(start), endDate: toIsoDate(today), label: 'Last 30 days' };
}
