export interface AccountBalance {
  amount: number;
}

export type DatePreset = '7d' | '30d' | 'this_month' | 'last_month';

export interface DateRangeSelection {
  preset: DatePreset;
  startDate: string;
  endDate: string;
  label: string;
}
