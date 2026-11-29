import { FormEvent, useState } from 'react';
import { api } from '../services/api';
import { PublicJobSite, User } from '../types';

type Props = {
  token: string | null;
  user: User | null;
  jobSites: PublicJobSite[];
  canManage: (ownerId?: number | null) => boolean;
  onReload: () => void;
  setNotice: (msg: string) => void;
};

export function PublicJobsitesTab({ token, user, jobSites, canManage, onReload, setNotice }: Props) {
  const [siteName, setSiteName] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [siteType, setSiteType] = useState<'RSS' | 'JSON'>('RSS');
  const [siteCheckMsg, setSiteCheckMsg] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  async function inspectFeedUrl(urlToCheck = siteUrl) {
    if (!urlToCheck.trim()) return;
    setSiteCheckMsg('Checking feed...');
    try {
      const r = await api.inspectJobSite(token, urlToCheck.trim());
      if (r.ok) {
        const data = await r.json();
        setSiteCheckMsg(data.message || '');
        if (data.valid) {
          if (data.feedType === 'RSS' || data.feedType === 'JSON') setSiteType(data.feedType);
          if (data.name && !siteName.trim()) setSiteName(data.name);
        }
      }
    } catch {
      setSiteCheckMsg('Could not inspect URL');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const isEdit = editingId !== null;
    const r = await api.saveJobSite(token, editingId, { name: siteName, feedUrl: siteUrl, feedType: siteType });
    if (r.ok) {
      setSiteName('');
      setSiteUrl('');
      setSiteCheckMsg('');
      setEditingId(null);
      setNotice(isEdit ? 'Public jobsite updated' : 'Public jobsite submitted for approval. Review takes 10 to 15 days.');
      onReload();
    } else {
      setNotice('Sign in or check permissions to save public jobsite');
    }
  }

  return (
    <section>
      <div className="panel">
        <h2>Add public jobsite</h2>
        <p className="muted">
          Submitted sites require approval before they are included in Websearch (approval takes 10 to 15 days).
          Paste an RSS or JSON URL and click <strong>Check RSS / Auto-fill</strong> to detect fields automatically.
        </p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="site-url">Public feed / API URL</label>
          <div className="row" style={{ marginBottom: 12 }}>
            <input
              id="site-url"
              type="url"
              required
              placeholder="https://example.com/jobs.rss"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              onBlur={() => inspectFeedUrl(siteUrl)}
            />
            <button type="button" className="secondary" onClick={() => inspectFeedUrl(siteUrl)}>
              Check RSS / Auto-fill
            </button>
          </div>
          {siteCheckMsg && <p className="muted" style={{ marginTop: 0 }}>{siteCheckMsg}</p>}
          <label htmlFor="site-name">Site name</label>
          <input
            id="site-name"
            required
            placeholder="e.g. Himalayas, Remotive, Custom RSS"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
          />
          <label htmlFor="site-type">Feed type</label>
          <select
            id="site-type"
            value={siteType}
            onChange={(e) => setSiteType(e.target.value as 'RSS' | 'JSON')}
            style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #ccd3df', marginBottom: 12 }}
          >
            <option value="RSS">RSS / XML Feed</option>
            <option value="JSON">JSON API</option>
          </select>
          <div className="row">
            <button type="submit">{editingId !== null ? 'Update jobsite' : 'Add jobsite'}</button>
            {editingId !== null && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setEditingId(null);
                  setSiteName('');
                  setSiteUrl('');
                  setSiteCheckMsg('');
                }}
              >
                Cancel edit
              </button>
            )}
            {user?.role === 'ADMIN' && (
              <button
                type="button"
                className="secondary"
                onClick={async () => {
                  const r = await api.seedDefaultJobSites(token);
                  if (r.ok) {
                    setNotice('Loaded sample public jobsites for multiple countries');
                    onReload();
                  }
                }}
              >
                Load sample country feeds
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="sectionhead">
        <h2>Configured public jobsites</h2>
        <span>{jobSites.length} saved</span>
      </div>
      <div className="cards">
        {jobSites.map((s) => (
          <article className="job" key={s.id}>
            <div className="jobtop">
              <span className="pill">{s.feedType}</span>
              <span className="muted">
                {s.approvalStatus === 'PENDING_APPROVAL'
                  ? 'Pending approval (10–15 days)'
                  : `${s.approvalStatus} · ${s.enabled ? 'Enabled' : 'Disabled'}`}
              </span>
            </div>
            <h3>{s.name}</h3>
            <p className="muted" style={{ wordBreak: 'break-all' }}>{s.feedUrl}</p>
            <div className="row" style={{ marginTop: 12 }}>
              {user?.role === 'ADMIN' && s.approvalStatus === 'PENDING_APPROVAL' && (
                <button
                  type="button"
                  onClick={async () => {
                    await api.approveJobSite(token, s.id);
                    setNotice('Public jobsite approved and enabled');
                    onReload();
                  }}
                >
                  Approve
                </button>
              )}
              {canManage(s.createdByUserId) && (
                <>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingId(s.id);
                      setSiteName(s.name);
                      setSiteUrl(s.feedUrl);
                      setSiteType(s.feedType);
                    }}
                  >
                    Edit
                  </button>
                  {s.approvalStatus === 'APPROVED' && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={async () => {
                        await api.toggleJobSite(token, s.id);
                        onReload();
                      }}
                    >
                      {s.enabled ? 'Pause / Disable' : 'Enable'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary"
                    onClick={async () => {
                      await api.deleteJobSite(token, s.id);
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
