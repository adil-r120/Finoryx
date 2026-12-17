import { useEffect, useRef, useState } from 'react';
import { ChevronDown, FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ReportDownloadMenuProps {
  label?: string;
  onDownloadPdf?: () => Promise<void> | void;
  onDownloadCsv?: () => Promise<void> | void;
  disabled?: boolean;
  privacyHidden?: boolean;
  onFeedback?: (feedback: { type: 'success' | 'error'; message: string } | null) => void;
}

export function ReportDownloadMenu({
  label = 'Download Report',
  onDownloadPdf,
  onDownloadCsv,
  disabled = false,
  privacyHidden = false,
  onFeedback,
}: ReportDownloadMenuProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'pdf' | 'csv'>('idle');
  const containerRef = useRef<HTMLDivElement>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => {
      cancelledRef.current = true;
      document.removeEventListener('mousedown', handleOutside);
    };
  }, []);

  const isBusy = status !== 'idle';

  const runAction = async (kind: 'pdf' | 'csv', fn?: () => Promise<void> | void) => {
    if (!fn || isBusy || disabled || privacyHidden) return;
    setOpen(false);
    setStatus(kind);
    onFeedback?.(null);
    try {
      await fn();
      if (!cancelledRef.current) {
        onFeedback?.({
          type: 'success',
          message: kind === 'pdf' ? 'PDF report download started.' : 'CSV export download started.',
        });
      }
    } catch {
      if (!cancelledRef.current) {
        onFeedback?.({
          type: 'error',
          message: `Failed to generate ${kind.toUpperCase()} report. Please retry.`,
        });
      }
    } finally {
      if (!cancelledRef.current) {
        setStatus('idle');
      }
    }
  };

  const buttonText =
    status === 'pdf' ? 'Generating PDF…' : status === 'csv' ? 'Exporting CSV…' : label;

  return (
    <div ref={containerRef} className="relative inline-block">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={disabled || isBusy || privacyHidden}
        isLoading={isBusy}
        title={privacyHidden ? 'Reveal financial values before exporting reports' : undefined}
        onClick={() => setOpen((prev) => !prev)}
        leftIcon={<FileDown className="h-3.5 w-3.5" />}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="inline-flex items-center gap-1.5">
          {buttonText}
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Button>

      {open && !isBusy && !privacyHidden && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1.5 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-lg"
        >
          {onDownloadPdf && (
            <button
              type="button"
              role="menuitem"
              onClick={() => void runAction('pdf', onDownloadPdf)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <FileText className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              Download PDF
            </button>
          )}
          {onDownloadCsv && (
            <button
              type="button"
              role="menuitem"
              onClick={() => void runAction('csv', onDownloadCsv)}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#0284C7]" aria-hidden="true" />
              Export CSV
            </button>
          )}
        </div>
      )}
    </div>
  );
}
