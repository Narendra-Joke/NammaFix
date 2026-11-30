import type { ComplaintReport } from "@nammafix/shared";

interface ComplaintDeleteButtonProps {
  report: ComplaintReport | null;
  label: string;
  loadingLabel: string;
  busy: boolean;
  disabled?: boolean;
  onDelete: (report: ComplaintReport) => void;
  className?: string;
}

export default function ComplaintDeleteButton({ report, label, loadingLabel, busy, disabled = false, onDelete, className = "" }: ComplaintDeleteButtonProps) {
  if (!report) return null;
  return (
    <button
      className={`secondary-button delete-button ${className}`.trim()}
      type="button"
      aria-label={`${busy ? loadingLabel : label} ${report.referenceId}`}
      onClick={() => onDelete(report)}
      disabled={disabled || busy}
    >
      {busy ? loadingLabel : label}
    </button>
  );
}
