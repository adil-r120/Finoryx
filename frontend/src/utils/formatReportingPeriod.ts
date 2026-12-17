export type AnalyticsPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | '3m'
  | 'custom';

export interface ReportingRange {
  preset: AnalyticsPreset;
  startDate: string;
  endDate: string;
  label: string;
}

function formatKolkataDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function resolveReportingPeriod(
  preset: AnalyticsPreset,
  customStart?: string,
  customEnd?: string
): ReportingRange {
  const now = new Date();
  const todayStr = formatKolkataDate(now);
  const [y, m, d] = todayStr.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));

  const shiftDays = (days: number): string => {
    const dt = new Date(base);
    dt.setUTCDate(dt.getUTCDate() + days);
    return dt.toISOString().slice(0, 10);
  };

  switch (preset) {
    case 'today':
      return { preset, startDate: todayStr, endDate: todayStr, label: 'Today' };
    case 'yesterday': {
      const yest = shiftDays(-1);
      return { preset, startDate: yest, endDate: yest, label: 'Yesterday' };
    }
    case '7d':
      return { preset, startDate: shiftDays(-6), endDate: todayStr, label: 'Last 7 days' };
    case 'this_month': {
      const start = `${String(y)}-${String(m).padStart(2, '0')}-01`;
      return { preset, startDate: start, endDate: todayStr, label: 'This month' };
    }
    case 'last_month': {
      const firstPrev = new Date(Date.UTC(y, m - 2, 1));
      const lastPrev = new Date(Date.UTC(y, m - 1, 0));
      return {
        preset,
        startDate: firstPrev.toISOString().slice(0, 10),
        endDate: lastPrev.toISOString().slice(0, 10),
        label: 'Last month',
      };
    }
    case '3m':
      return { preset, startDate: shiftDays(-89), endDate: todayStr, label: 'Last 3 months' };
    case 'custom': {
      const validStartRaw = customStart && /^\d{4}-\d{2}-\d{2}$/.test(customStart) ? customStart : shiftDays(-29);
      const validEndRaw = customEnd && /^\d{4}-\d{2}-\d{2}$/.test(customEnd) ? customEnd : todayStr;
      const validStart = validStartRaw > todayStr ? todayStr : validStartRaw;
      const validEnd = validEndRaw > todayStr ? todayStr : validEndRaw;
      return {
        preset,
        startDate: validStart <= validEnd ? validStart : validEnd,
        endDate: validEnd >= validStart ? validEnd : validStart,
        label: 'Custom range',
      };
    }
    case '30d':
    default:
      return { preset: '30d', startDate: shiftDays(-29), endDate: todayStr, label: 'Last 30 days' };
  }
}
