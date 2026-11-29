import { useEffect, useRef, useState, FormEvent } from 'react';

const API = 'http://localhost:8080/api';

type Job = {
  id: number;
  title: string;
  company: string;
  location: string;
  source: string;
  url: string;
  matchScore: number;
  matchReason: string;
};

type Application = {
  id: number;
  status: string;
  coverLetter: string;
  job: Job;
};

type User = {
  id: number;
  email: string;
  fullName: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
};

type Profile = {
  id: number;
  cvText: string | null;
  keywords: string;
  locations: string;
  preferredEmployment: string;
};

type PublicJobSite = {
  id: number;
  name: string;
  feedUrl: string;
  feedType: 'RSS' | 'JSON';
  approvalStatus: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  enabled: boolean;
  createdByUserId?: number | null;
};

type CompanySite = {
  id: number;
  companyName: string;
  careersUrl: string;
  notes: string;
  enabled: boolean;
  createdByUserId?: number | null;
};

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('job_agent_token'));
  const [user, setUser] = useState<User | null>(null);
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authError, setAuthError] = useState('');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [visibleCount, setVisibleCount] = useState<number>(20);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [jobSites, setJobSites] = useState<PublicJobSite[]>([]);
  const [siteName, setSiteName] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [siteType, setSiteType] = useState<'RSS' | 'JSON'>('RSS');
  const [siteCheckMsg, setSiteCheckMsg] = useState('');
  const [editingJobSiteId, setEditingJobSiteId] = useState<number | null>(null);
  const [companySites, setCompanySites] = useState<CompanySite[]>([]);
  const [companyName, setCompanyName] = useState('');
  const [careersUrl, setCareersUrl] = useState('');
  const [companyNotes, setCompanyNotes] = useState('');
  const [editingCompanySiteId, setEditingCompanySiteId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'jobs' | 'websearch' | 'jobsites' | 'companysites' | 'applications' | 'profile'>('jobs');

  function canManage(createdByUserId?: number | null): boolean {
    if (!user) return false;
    if (user.role === 'ADMIN') return true;
    return createdByUserId != null && createdByUserId === user.id;
  }
  const [localKeywords, setLocalKeywords] = useState('');
  const [localLocations, setLocalLocations] = useState('');
  const [keywords, setKeywords] = useState('Java Spring Boot, AI Engineer');
  const [locations, setLocations] = useState('Germany, Switzerland, France');
  const [preferredEmployment, setPreferredEmployment] = useState('Full-time,Contract');
  const [cvLength, setCvLength] = useState<number>(0);
  const [notice, setNotice] = useState('');

  function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
    const h: Record<string, string> = { ...extra };
    if (token) h['Authorization'] = `Bearer ${token}`;
    return h;
  }

  function applyProfile(p: Profile | null) {
    if (!p) return;
    if (p.keywords) setKeywords(p.keywords);
    if (p.locations) setLocations(p.locations);
    if (p.preferredEmployment) setPreferredEmployment(p.preferredEmployment);
    setCvLength(p.cvText ? p.cvText.length : 0);
  }

  async function load(kw = localKeywords, loc = localLocations) {
    try {
      const params = new URLSearchParams();
      if (kw.trim()) params.set('keywords', kw.trim());
      if (loc.trim()) params.set('locations', loc.trim());
      const query = params.toString() ? `?${params.toString()}` : '';

      const [jobsRes, appsRes, profRes, sitesRes, companyRes] = await Promise.all([
        fetch(API + '/jobs' + query, { headers: authHeaders() }),
        fetch(API + '/applications', { headers: authHeaders() }),
        fetch(API + '/profile', { headers: authHeaders() }),
        fetch(API + '/jobsites', { headers: authHeaders() }),
        fetch(API + '/company-sites', { headers: authHeaders() }),
      ]);
      if (jobsRes.ok) {
        setJobs(await jobsRes.json());
        setVisibleCount(20);
      }
      if (appsRes.ok) setApps(await appsRes.json());
      if (profRes.ok) applyProfile(await profRes.json());
      if (sitesRes.ok) setJobSites(await sitesRes.json());
      if (companyRes.ok) setCompanySites(await companyRes.json());
    } catch {
      setNotice('Backend not reachable. Start the Spring Boot service on port 8080.');
    }
  }

  async function loadSession(currentToken: string | null) {
    if (!currentToken) {
      setUser(null);
      return;
    }
    try {
      const res = await fetch(API + '/auth/me', {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        applyProfile(data.profile);
      } else {
        localStorage.removeItem('job_agent_token');
        setToken(null);
        setUser(null);
      }
    } catch {
      // Backend may be starting up
    }
  }

  useEffect(() => {
    loadSession(token);
  }, [token]);

  useEffect(() => {
    load();
  }, [token]);

  useEffect(() => {
    if (activeTab !== 'jobs') return;
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + 20, jobs.length));
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab, jobs.length]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    const endpoint = authModal === 'register' ? '/auth/register' : '/auth/login';
    const body =
      authModal === 'register'
        ? { email: authEmail, password: authPassword, fullName: authFullName }
        : { email: authEmail, password: authPassword };

    try {
      const res = await fetch(API + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      localStorage.setItem('job_agent_token', data.token);
      setToken(data.token);
      setUser(data.user);
      applyProfile(data.profile);
      setAuthModal(null);
      setAuthPassword('');
      setNotice(`Signed in as ${data.user.fullName || data.user.email}`);
    } catch {
      setAuthError('Could not connect to server');
    }
  }

  async function handleLogout() {
    if (token) {
      await fetch(API + '/auth/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
    }
    localStorage.removeItem('job_agent_token');
    setToken(null);
    setUser(null);
    setNotice('Signed out');
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const res = await fetch(API + '/profile', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ keywords, locations, preferredEmployment }),
    });
    if (res.ok) {
      applyProfile(await res.json());
      setNotice('Profile preferences saved');
    } else {
      setNotice('Failed to save profile');
    }
  }

  async function search() {
    const r = await fetch(API + '/jobs/search', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        keywords: keywords.split(',').map((x) => x.trim()).filter(Boolean),
        locations: locations.split(',').map((x) => x.trim()).filter(Boolean),
      }),
    });
    setNotice(r.ok ? 'Search completed' : 'Search failed');
    load();
  }

  async function runWebAgent() {
    setNotice('Web Search Agent running...');
    const r = await fetch(API + '/agents/web-search', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        keywords: keywords.split(',').map((x) => x.trim()).filter(Boolean),
        locations: locations.split(',').map((x) => x.trim()).filter(Boolean),
        employmentType: preferredEmployment,
      }),
    });
    if (r.ok) {
      const res = await r.json();
      setNotice(`Web Agent fetched ${res.fetched} jobs and saved ${res.saved} new matches.`);
      load();
    } else {
      setNotice('Web Search Agent failed');
    }
  }

  async function upload() {
    const f = (document.getElementById('cvfile') as HTMLInputElement).files?.[0];
    if (!f) return;
    const d = new FormData();
    d.append('file', f);
    const r = await fetch(API + '/profile/cv', {
      method: 'POST',
      headers: authHeaders(),
      body: d,
    });
    if (r.ok) {
      const data = await r.json();
      setCvLength(Number(data.characters || 0));
      setNotice('CV uploaded and parsed');
    } else {
      setNotice('CV upload failed');
    }
  }

  async function prepare(id: number) {
    const r = await fetch(`${API}/jobs/${id}/prepare`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (r.ok) {
      setNotice('Application draft created; review it below.');
      load();
    } else {
      setNotice('Could not prepare draft. Make sure you have uploaded a CV.');
    }
  }

  async function approve(id: number) {
    await fetch(`${API}/applications/${id}/approve`, {
      method: 'POST',
      headers: authHeaders(),
    });
    setNotice('Draft approved. Submit it on the employer website, then mark it submitted here.');
    load();
  }

  async function markSubmitted(id: number) {
    await fetch(`${API}/applications/${id}/mark-submitted`, {
      method: 'POST',
      headers: authHeaders(),
    });
    load();
  }

  async function inspectFeedUrl(urlToCheck = siteUrl) {
    if (!urlToCheck.trim()) return;
    setSiteCheckMsg('Checking feed...');
    try {
      const r = await fetch(`${API}/jobsites/inspect?url=${encodeURIComponent(urlToCheck.trim())}`, {
        headers: authHeaders(),
      });
      if (r.ok) {
        const data = await r.json();
        setSiteCheckMsg(data.message || '');
        if (data.valid) {
          if (data.feedType === 'RSS' || data.feedType === 'JSON') {
            setSiteType(data.feedType);
          }
          if (data.name && !siteName.trim()) {
            setSiteName(data.name);
          }
        }
      }
    } catch {
      setSiteCheckMsg('Could not inspect URL');
    }
  }

  async function addJobSite(e: FormEvent) {
    e.preventDefault();
    const isEdit = editingJobSiteId !== null;
    const url = isEdit ? `${API}/jobsites/${editingJobSiteId}` : `${API}/jobsites`;
    const r = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ name: siteName, feedUrl: siteUrl, feedType: siteType }),
    });
    if (r.ok) {
      setSiteName('');
      setSiteUrl('');
      setSiteCheckMsg('');
      setEditingJobSiteId(null);
      setNotice(isEdit ? 'Public jobsite updated' : 'Public jobsite submitted for approval. Review takes 10 to 15 days.');
      load();
    } else {
      setNotice('Sign in or check permissions to save public jobsite');
    }
  }

  async function approveJobSite(id: number) {
    await fetch(`${API}/jobsites/${id}/approve`, { method: 'PATCH', headers: authHeaders() });
    setNotice('Public jobsite approved and enabled');
    load();
  }

  async function toggleJobSite(id: number) {
    await fetch(`${API}/jobsites/${id}/toggle`, { method: 'PATCH', headers: authHeaders() });
    load();
  }

  async function deleteJobSite(id: number) {
    await fetch(`${API}/jobsites/${id}`, { method: 'DELETE', headers: authHeaders() });
    load();
  }

  async function seedDefaultJobSites() {
    const r = await fetch(`${API}/jobsites/seed-defaults`, { method: 'POST', headers: authHeaders() });
    if (r.ok) {
      setNotice('Loaded sample public jobsites for multiple countries');
      load();
    }
  }

  async function addCompanySite(e: FormEvent) {
    e.preventDefault();
    const isEdit = editingCompanySiteId !== null;
    const url = isEdit ? `${API}/company-sites/${editingCompanySiteId}` : `${API}/company-sites`;
    const r = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ companyName, careersUrl, notes: companyNotes }),
    });
    if (r.ok) {
      setCompanyName('');
      setCareersUrl('');
      setCompanyNotes('');
      setEditingCompanySiteId(null);
      setNotice(isEdit ? 'Company site updated' : 'Company site added');
      load();
    } else {
      setNotice('Sign in or check permissions to save company site');
    }
  }

  async function toggleCompanySite(id: number) {
    await fetch(`${API}/company-sites/${id}/toggle`, { method: 'PATCH', headers: authHeaders() });
    load();
  }

  async function deleteCompanySite(id: number) {
    await fetch(`${API}/company-sites/${id}`, { method: 'DELETE', headers: authHeaders() });
    load();
  }

  return (
    <main>
      <header>
        <div>
          <small>JAVA 21 · SPRING AI · MULTI-AGENT</small>
          <h1>AI Job Search Agent</h1>
          <p>Discover, match, prepare and track job applications.</p>
        </div>
        <div className="row">
          <span className="pill">Approval mode enabled</span>
          {user ? (
            <div className="userbar">
              <span className="userbadge" title={user.email}>
                {user.fullName || user.email} {user.role === 'ADMIN' ? '· ADMIN' : ''}
              </span>
              <button type="button" className="secondary" onClick={handleLogout}>
                Sign out
              </button>
            </div>
          ) : (
            <div className="row">
              <button type="button" className="secondary" onClick={() => { setAuthError(''); setAuthModal('login'); }}>
                Sign in
              </button>
              <button type="button" onClick={() => { setAuthError(''); setAuthModal('register'); }}>
                Register
              </button>
            </div>
          )}
        </div>
      </header>

      {notice && <p className="notice">{notice}</p>}

      <nav className="tabs" aria-label="Main navigation">
        <button
          type="button"
          className={`tab ${activeTab === 'jobs' ? 'active' : ''}`}
          onClick={() => setActiveTab('jobs')}
        >
          Discovered Jobs ({jobs.length})
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'websearch' ? 'active' : ''}`}
          onClick={() => setActiveTab('websearch')}
        >
          Websearch
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'jobsites' ? 'active' : ''}`}
          onClick={() => setActiveTab('jobsites')}
        >
          Public Jobsites ({jobSites.length})
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'companysites' ? 'active' : ''}`}
          onClick={() => setActiveTab('companysites')}
        >
          Company Sites ({companySites.length})
        </button>
        {user && (
          <>
            <button
              type="button"
              className={`tab ${activeTab === 'applications' ? 'active' : ''}`}
              onClick={() => setActiveTab('applications')}
            >
              Application Tracker ({apps.length})
            </button>
            <button
              type="button"
              className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Candidate Profile
            </button>
          </>
        )}
      </nav>

      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sectionhead">
              <h2 id="auth-modal-title">{authModal === 'register' ? 'Create account' : 'Sign in'}</h2>
              <button type="button" className="secondary" onClick={() => setAuthModal(null)} aria-label="Close">
                ✕
              </button>
            </div>
            {authError && <p className="error">{authError}</p>}
            <form onSubmit={handleAuthSubmit}>
              {authModal === 'register' && (
                <>
                  <label htmlFor="auth-name">Full name</label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    placeholder="Jane Doe"
                  />
                </>
              )}
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={authModal === 'register' ? 'new-password' : 'current-password'}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
              <div className="row" style={{ marginTop: 12 }}>
                <button type="submit">{authModal === 'register' ? 'Create account' : 'Sign in'}</button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setAuthError('');
                    setAuthModal(authModal === 'register' ? 'login' : 'register');
                  }}
                >
                  {authModal === 'register' ? 'Already have an account? Sign in' : 'Need an account? Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <section className="panel">
          <div className="sectionhead">
            <h2>Candidate profile</h2>
            {user && <span className="muted">{user.email}</span>}
          </div>
          <div className="row" style={{ marginBottom: 12 }}>
            <input id="cvfile" type="file" accept=".pdf,.docx,.txt" />
            <button type="button" onClick={upload}>Upload CV</button>
            <span className="muted">
              {cvLength > 0 ? `CV stored (${cvLength.toLocaleString()} characters)` : 'No CV uploaded yet'}
            </span>
          </div>
          <form onSubmit={saveProfile}>
            <label htmlFor="prof-employment">Preferred employment</label>
            <input
              id="prof-employment"
              value={preferredEmployment}
              onChange={(e) => setPreferredEmployment(e.target.value)}
              placeholder="Full-time, Contract"
            />
            <button type="submit" className="secondary">Save profile preferences</button>
          </form>
        </section>
      )}

      {activeTab === 'websearch' && (
        <section className="panel">
          <h2>Websearch</h2>
          <label htmlFor="search-keywords">Keywords</label>
          <input id="search-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
          <label htmlFor="search-locations">Locations</label>
          <input id="search-locations" value={locations} onChange={(e) => setLocations(e.target.value)} />
          <div className="row">
            <button type="button" onClick={search}>Search jobs</button>
            <button type="button" className="secondary" onClick={runWebAgent}>Run Web Search Agent</button>
          </div>
        </section>
      )}

      {activeTab === 'jobsites' && (
        <section>
          <div className="panel">
            <h2>Add public jobsite</h2>
            <p className="muted">
              Submitted sites require approval before they are included in Websearch (approval takes 10 to 15 days).
              Paste an RSS or JSON URL and click <strong>Check RSS / Auto-fill</strong> to detect fields automatically.
            </p>
            <form onSubmit={addJobSite}>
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
                <button type="submit">{editingJobSiteId !== null ? 'Update jobsite' : 'Add jobsite'}</button>
                {editingJobSiteId !== null && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingJobSiteId(null);
                      setSiteName('');
                      setSiteUrl('');
                      setSiteCheckMsg('');
                    }}
                  >
                    Cancel edit
                  </button>
                )}
                {user?.role === 'ADMIN' && (
                  <button type="button" className="secondary" onClick={seedDefaultJobSites}>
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
                    <button type="button" onClick={() => approveJobSite(s.id)}>
                      Approve
                    </button>
                  )}
                  {canManage(s.createdByUserId) && (
                    <>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setEditingJobSiteId(s.id);
                          setSiteName(s.name);
                          setSiteUrl(s.feedUrl);
                          setSiteType(s.feedType);
                        }}
                      >
                        Edit
                      </button>
                      {s.approvalStatus === 'APPROVED' && (
                        <button type="button" className="secondary" onClick={() => toggleJobSite(s.id)}>
                          {s.enabled ? 'Pause / Disable' : 'Enable'}
                        </button>
                      )}
                      <button type="button" className="secondary" onClick={() => deleteJobSite(s.id)}>
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'companysites' && (
        <section>
          <div className="panel">
            <h2>Add company site</h2>
            <p className="muted">
              Track direct company career pages (no RSS required). Open them directly or keep notes on target roles.
            </p>
            <form onSubmit={addCompanySite}>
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
                <button type="submit">{editingCompanySiteId !== null ? 'Update company site' : 'Add company site'}</button>
                {editingCompanySiteId !== null && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditingCompanySiteId(null);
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
                          setEditingCompanySiteId(c.id);
                          setCompanyName(c.companyName);
                          setCareersUrl(c.careersUrl);
                          setCompanyNotes(c.notes || '');
                        }}
                      >
                        Edit
                      </button>
                      <button type="button" className="secondary" onClick={() => toggleCompanySite(c.id)}>
                        {c.enabled ? 'Pause / Disable' : 'Activate'}
                      </button>
                      <button type="button" className="secondary" onClick={() => deleteCompanySite(c.id)}>
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'jobs' && (
        <section>
          <div className="panel">
            <h2>Search local discovered jobs</h2>
            <div className="row">
              <input
                aria-label="Filter local jobs by keywords"
                placeholder="Keywords (e.g. Java, Spring Boot, React)"
                value={localKeywords}
                onChange={(e) => setLocalKeywords(e.target.value)}
              />
              <input
                aria-label="Filter local jobs by locations"
                placeholder="Locations (e.g. Germany, Remote)"
                value={localLocations}
                onChange={(e) => setLocalLocations(e.target.value)}
              />
              <button type="button" onClick={() => load(localKeywords, localLocations)}>
                Search local jobs
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setLocalKeywords('');
                  setLocalLocations('');
                  load('', '');
                }}
              >
                Reset
              </button>
            </div>
          </div>

          <div className="sectionhead">
            <h2>Discovered jobs</h2>
            <span>Showing {Math.min(visibleCount, jobs.length)} of {jobs.length} stored</span>
          </div>
          <div className="cards">
            {jobs.slice(0, visibleCount).map((j) => (
              <article className="job" key={j.id}>
                <div className="jobtop">
                  <span className="pill">{j.source}</span>
                  <b>{Math.round(j.matchScore || 0)}% match</b>
                </div>
                <h3>{j.title}</h3>
                <p>{j.company} · {j.location}</p>
                <p className="muted">{j.matchReason}</p>
                <div className="row">
                  <a href={j.url} target="_blank" rel="noreferrer">View original posting ↗</a>
                  <button type="button" onClick={() => prepare(j.id)}>Prepare application</button>
                </div>
              </article>
            ))}
          </div>
          {visibleCount < jobs.length && (
            <div ref={loadMoreRef} style={{ textAlign: 'center', padding: '24px 0' }}>
              <button
                type="button"
                className="secondary"
                onClick={() => setVisibleCount((prev) => Math.min(prev + 20, jobs.length))}
              >
                Load next 20 jobs ({jobs.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </section>
      )}

      {activeTab === 'applications' && (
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
                    <button type="button" onClick={() => approve(a.id)}>Approve draft</button>
                  )}
                  {a.status === 'APPROVED' && (
                    <button type="button" onClick={() => markSubmitted(a.id)}>Mark submitted</button>
                  )}
                  <a href={a.job.url} target="_blank" rel="noreferrer">Open employer application ↗</a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <footer>
        Applications are never submitted automatically. Approval records your authorization; complete the actual submission on the employer's site.
      </footer>
    </main>
  );
}
