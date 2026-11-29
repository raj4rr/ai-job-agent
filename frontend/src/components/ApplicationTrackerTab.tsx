import { Application } from '../types';

type Props = {
  apps: Application[];
  onApprove: (id: number) => void;
  onMarkSubmitted: (id: number) => void;
};

export function ApplicationTrackerTab({ apps, onApprove, onMarkSubmitted }: Props) {
  return (
    <section>
      <div className="sectionhead">
        <h2>Application tracker</h2>
        <span>{apps.length} drafts / applications</span>
      </div>
      <div className="cards">
        {apps.map((a) => (
          <article className="job" key={a.id}>
            <span className="pill">{a.status}</span>
            <h3>{a.job.title} — {a.job.company}</h3>
            <details>
              <summary>Review cover letter</summary>
              <pre>{a.coverLetter}</pre>
            </details>
            <div className="row">
              {a.status === 'PENDING_APPROVAL' && (
                <button type="button" onClick={() => onApprove(a.id)}>Approve draft</button>
              )}
              {a.status === 'APPROVED' && (
                <button type="button" onClick={() => onMarkSubmitted(a.id)}>Mark submitted</button>
              )}
              <a href={a.job.url} target="_blank" rel="noreferrer">Open employer application ↗</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
