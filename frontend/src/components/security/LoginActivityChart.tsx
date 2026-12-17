import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { SecurityAuditSummaryDto } from '@/types/security';

interface LoginActivityChartProps {
  summary?: SecurityAuditSummaryDto;
  isLoading: boolean;
}

export function LoginActivityChart({ summary, isLoading }: LoginActivityChartProps) {
  const daily = summary?.dailyActivity ?? [];
  const distribution = summary
    ? [
        { name: 'Sign-in OK', count: summary.loginSuccessCount },
        { name: 'Sign-in Fail', count: summary.loginFailedCount },
        { name: 'Denied', count: summary.accessDeniedCount },
        { name: 'Status', count: summary.accountStatusChangeCount },
        { name: 'Password', count: summary.passwordChangedCount },
        { name: 'Logout', count: summary.logoutCount },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Card
          title="Sign-in Activity Over Time"
          description="Successful vs. failed sign-in events by UTC date"
          className="h-full"
        >
          {isLoading ? (
            <Skeleton className="h-56 w-full rounded-xl" />
          ) : daily.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-[var(--text-secondary)]">
              No sign-in activity recorded in the selected window.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="successCount"
                    name="Successful sign-in"
                    fill="#059669"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="failedCount"
                    name="Failed sign-in"
                    fill="#DC2626"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="lg:col-span-5">
        <Card
          title="Security Event Distribution"
          description={`${summary?.totalEvents ?? 0} total recorded events`}
          className="h-full"
        >
          {isLoading ? (
            <Skeleton className="h-56 w-full rounded-xl" />
          ) : !summary || summary.totalEvents === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-[var(--text-secondary)]">
              No security events recorded yet.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution} layout="vertical" margin={{ left: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={78}
                    tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '10px',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Events"
                    fill="#2563EB"
                    radius={[0, 4, 4, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
