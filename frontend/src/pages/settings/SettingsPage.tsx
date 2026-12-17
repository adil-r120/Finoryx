import { ArrowRight, Cpu, LogOut, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';
import { PrivacySettings } from '@/components/settings/PrivacySettings';
import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm';
import { useAuth } from '@/hooks/useAuth';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <DashboardLayout title="Settings" breadcrumb="Account">
      <DashboardHeader
        greeting="Settings"
        subtitle="Manage appearance, financial privacy preferences, and account security."
      />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <AppearanceSettings />
            <PrivacySettings />
            <Card
              title="Application Information"
              description="Active MidasCore 2.0 platform capabilities"
            >
              <dl className="divide-y divide-[var(--border-subtle)] text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--text-secondary)]">Application</dt>
                  <dd className="font-semibold text-[var(--text-primary)]">MidasCore 2.0</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--text-secondary)]">Release</dt>
                  <dd className="font-mono text-xs text-[var(--text-primary)]">1.0.0</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--text-secondary)]">Capabilities</dt>
                  <dd className="flex flex-wrap justify-end gap-1.5">
                    <Badge variant="info">Ledger</Badge>
                    <Badge variant="info">Analytics</Badge>
                    <Badge variant="info">ML Risk</Badge>
                    <Badge variant="success">Midas AI</Badge>
                  </dd>
                </div>
              </dl>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <Card
              title="Security"
              description="Account status and password management"
            >
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                    <span className="font-medium text-[var(--text-primary)]">Account status:</span>
                    <Badge variant={user.enabled ? 'success' : 'danger'}>
                      {user.enabled ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleSignOut()}
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  >
                    Sign out
                  </Button>
                </div>

                <ChangePasswordForm />
              </div>
            </Card>

            {(user.role === 'ADMIN' || user.role === 'ANALYST') && (
              <Card
                title="ML Model Performance"
                description="Inspect offline Random Forest benchmark evaluations and version comparisons"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
                    <Cpu className="h-4 w-4 text-[var(--accent-emerald)]" aria-hidden="true" />
                    <span>RandomForestClassifier (v1.0.0 &amp; v1.1.0)</span>
                  </div>
                  <Link to="/model-performance">
                    <Button variant="outline" size="sm">
                      <span>Open Model Performance</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
