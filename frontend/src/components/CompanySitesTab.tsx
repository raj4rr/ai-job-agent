import { FormEvent, useState } from 'react';
import { api } from '../services/api';
import { CompanySite } from '../types';

type Props = {
  token: string | null;
  companySites: CompanySite[];
  canManage: (ownerId?: number | null) => boolean;
  onReload: () => void;
  setNotice: (msg: string) => void;
};

export function CompanySitesTab({ token, companySites, canManage, onReload, setNotice }: Props) {
  const [companyName, setCompanyName] = useState('');
  const [careersUrl, setCareersUrl] = useState('');
  const [companyNotes, setCompanyNotes] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const isEdit = editingId !== null;
    const r = await api.saveCompanySite(token, editingId, { companyName, careersUrl, notes: companyNotes });
    if (r.ok) {
      setCompanyName('');
      setCareersUrl('');
      setCompanyNotes('');
      setEditingId(null);
      setNotice(isEdit ? 'Company site updated' : 'Company site added');
      onReload();
    } else {
      setNotice('Sign in or check permissions to save company site');
    }
  }

  return (
    <section>
      <div className="panel">
        <h2>Add company site</h2>
        <p className="muted">
          Track direct company career pages (no RSS required). Open them directly or keep notes on target roles.
        </p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="comp-name">Company name</label>
          <input
            id="comp-name"
            required
            placeholder="e.g. Stripe, Adyen, Bosch"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
          <label htmlFor="comp-url">Careers page URL</label>
          <input
            id="comp-url"
            type="url"
            required
            placeholder="https://company.com/careers"
            value={careersUrl}
            onChange={(e) => setCareersUrl(e.target.value)}
          />
          <label htmlFor="comp-notes">Notes (optional)</label>
          <input
            id="comp-notes"
            placeholder="e.g. Backend Java roles, Greenhouse board"
            value={companyNotes}
            onChange={(e) => setCompanyNotes(e.target.value)}
          />
          <div className="row">
            <button type="submit">{editingId !== null ? 'Update company site' : 'Add company site'}</button>
            {editingId !== null && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setEditingId(null);
                  setCompanyName('');
                  setCareersUrl('');
                  setCompanyNotes('');
                }}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="sectionhead">
        <h2>Saved company sites</h2>
        <span>{companySites.length} saved</span>
      </div>
      <div className="cards">
        {companySites.map((c) => (
          <article className="job" key={c.id}>
            <div className="jobtop">
              <span className="pill">Company</span>
              <span className="muted">{c.enabled ? 'Active' : 'Paused'}</span>
            </div>
            <h3>{c.companyName}</h3>
            {c.notes && <p className="muted">{c.notes}</p>}
            <p className="muted" style={{ wordBreak: 'break-all' }}>{c.careersUrl}</p>
            <div className="row" style={{ marginTop: 12 }}>
              <a href={c.careersUrl} target="_blank" rel="noreferrer">Open careers page ↗</a>
              {canManage(c.createdByUserId) && (
                <>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingId(c.id);
                      setCompanyName(c.companyName);
                      setCareersUrl(c.careersUrl);
                      setCompanyNotes(c.notes || '');
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={async () => {
                      await api.toggleCompanySite(token, c.id);
                      onReload();
                    }}
                  >
                    {c.enabled ? 'Pause / Disable' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={async () => {
                      await api.deleteCompanySite(token, c.id);
                      onReload();
                    }}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
