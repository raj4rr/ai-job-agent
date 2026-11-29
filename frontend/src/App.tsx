import { useEffect, useState, FormEvent } from 'react';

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
  createdAt: string;
};

type Profile = {
  id: number;
  cvText: string | null;
  keywords: string;
  locations: string;
  preferredEmployment: string;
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
  const [apps, setApps] = useState<Application[]>([]);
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

  async function load() {
    try {
      const [jobsRes, appsRes, profRes] = await Promise.all([
        fetch(API + '/jobs', { headers: authHeaders() }),
        fetch(API + '/applications', { headers: authHeaders() }),
        fetch(API + '/profile', { headers: authHeaders() }),
      ]);
      if (jobsRes.ok) setJobs(await jobsRes.json());
      if (appsRes.ok) setApps(await appsRes.json());
      if (profRes.ok) applyProfile(await profRes.json());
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
                {user.fullName || user.email}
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

      <section className="panel">
        <h2>Find jobs</h2>
        <label htmlFor="search-keywords">Keywords</label>
        <input id="search-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        <label htmlFor="search-locations">Locations</label>
        <input id="search-locations" value={locations} onChange={(e) => setLocations(e.target.value)} />
        <div className="row">
          <button type="button" onClick={search}>Search jobs</button>
          <button type="button" className="secondary" onClick={runWebAgent}>Run Web Search Agent</button>
        </div>
      </section>

      <section>
        <div className="sectionhead">
          <h2>Discovered jobs</h2>
          <span>{jobs.length} stored</span>
        </div>
        <div className="cards">
          {jobs.map((j) => (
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
      </section>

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

      <footer>
        Applications are never submitted automatically. Approval records your authorization; complete the actual submission on the employer's site.
      </footer>
    </main>
  );
}
