import type { Category, ComplaintReport, Language, Urgency } from "@nammafix/shared";
import { historyCopy } from "./historyCopy.js";
import type { ComplaintHistoryLoadStatus } from "./complaintHistoryState.js";
import { deleteCopy } from "./deleteCopy.js";
import ComplaintDeleteButton from "./ComplaintDeleteButton.js";

interface ComplaintHistoryProps {
  reports: ComplaintReport[];
  loadState: ComplaintHistoryLoadStatus;
  onRetry: () => void;
  onEdit: (report: ComplaintReport) => void;
  onDelete: (report: ComplaintReport) => void;
  deletePendingReferenceId?: string | null;
  deleteNotice?: boolean;
  editDisabled?: boolean;
  language: Language;
  labels: { category: string; location: string; urgency: string };
  categories: Record<Category, string>;
  urgencies: Record<Urgency, string>;
}

const dateLocales: Record<Language, string> = { en: "en-IN", hi: "hi-IN", kn: "kn-IN", mr: "mr-IN" };

function formatCreatedDate(value: string, language: Language): string {
  try {
    return new Intl.DateTimeFormat(dateLocales[language], { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function ComplaintHistory({ reports, loadState, onRetry, onEdit, onDelete, deletePendingReferenceId = null, deleteNotice = false, editDisabled = false, language, labels, categories, urgencies }: ComplaintHistoryProps) {
  const copy = historyCopy[language];
  const deletion = deleteCopy[language];
  return (
    <section className="history-card" id="complaint-history" aria-labelledby="history-title">
      <div className="section-heading compact"><span className="step-number" aria-hidden="true">↺</span><div><h2 id="history-title">{copy.title}</h2><p>{copy.explanation}</p></div></div>
      {deleteNotice && <p className="delete-success-message" role="status" aria-live="polite">{deletion.success}</p>}
      {loadState === "loading" && <p className="history-loading" role="status" aria-live="polite">{copy.loading}</p>}
      {loadState === "failed" && <div className="history-load-failure"><p className="error-message" role="alert">{copy.loadError}</p><button className="secondary-button" type="button" onClick={onRetry}>{copy.retry}</button></div>}
      {loadState === "loaded" && <p className="history-loaded" role="status" aria-live="polite">{copy.loaded}</p>}
      {loadState === "loaded" && reports.length === 0 ? <p className="history-empty">{copy.empty}</p> : loadState === "loaded" && <ol className="history-list">
        {reports.map((report) => <li className="history-item" id={`history-item-${report.referenceId}`} key={report.referenceId}>
          <div className="history-item-heading"><code>{report.referenceId}</code><div className="history-item-actions"><span className="local-status">{copy.status}</span><button className="secondary-button history-edit-button" type="button" onClick={() => onEdit(report)} disabled={editDisabled} aria-label={`${copy.edit} ${report.referenceId}`}>{copy.edit}</button><ComplaintDeleteButton report={report} label={deletion.button} loadingLabel={deletion.loading} busy={deletePendingReferenceId === report.referenceId} disabled={editDisabled || deletePendingReferenceId !== null} onDelete={onDelete} className="history-delete-button" /></div></div>
          <p className="history-description">{report.description}</p>
          <p className="history-created">{copy.created}: {formatCreatedDate(report.createdAt, language)}</p>
          <details>
            <summary>{copy.details}</summary>
            <dl className="history-details">
              <div><dt>{labels.category}</dt><dd>{categories[report.category]}</dd></div>
              <div><dt>{labels.location}</dt><dd>{report.location}</dd></div>
              <div><dt>{labels.urgency}</dt><dd>{urgencies[report.urgency]}</dd></div>
            </dl>
          </details>
        </li>)}
      </ol>}
    </section>
  );
}
