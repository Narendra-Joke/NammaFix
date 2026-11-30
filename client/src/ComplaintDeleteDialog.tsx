import type { ComplaintReport } from "@nammafix/shared";
import type { ComplaintDeleteCopy } from "./deleteCopy.js";

interface ComplaintDeleteDialogProps {
  report: ComplaintReport | null;
  copy: ComplaintDeleteCopy;
  busy: boolean;
  error: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ComplaintDeleteDialog({ report, copy, busy, error, onCancel, onConfirm }: ComplaintDeleteDialogProps) {
  if (!report) return null;
  return (
    <div className="delete-dialog-backdrop">
      <section
        className="delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        onKeyDown={(event) => { if (event.key === "Escape" && !busy) onCancel(); }}
      >
        <h2 id="delete-dialog-title">{copy.dialogTitle}</h2>
        <p id="delete-dialog-description">{copy.dialogDescription}</p>
        <p className="delete-dialog-reference"><span>{copy.referenceLabel}:</span> <code>{report.referenceId}</code></p>
        {error && <p className="error-message" role="alert">{copy.error}</p>}
        <div className="delete-dialog-actions">
          <button className="secondary-button" type="button" onClick={onCancel} disabled={busy} autoFocus>{copy.cancel}</button>
          <button className="secondary-button delete-button" type="button" onClick={onConfirm} disabled={busy}>
            {busy ? copy.loading : copy.confirm}
          </button>
        </div>
      </section>
    </div>
  );
}
