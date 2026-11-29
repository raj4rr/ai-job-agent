import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { ApplicationTrackerTab } from './components/ApplicationTrackerTab';
import { CandidateProfileTab } from './components/CandidateProfileTab';
import { CompanySitesTab } from './components/CompanySitesTab';
import { DiscoveredJobsTab } from './components/DiscoveredJobsTab';
import { PublicJobsitesTab } from './components/PublicJobsitesTab';
import { WebsearchTab } from './components/WebsearchTab';
import { useAuth } from './hooks/useAuth';
import { useJobAgent } from './hooks/useJobAgent';
import { TabId } from './types';

export default function App() {
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('jobs');

  const agent = useJobAgent(localStorage.getItem('job_agent_token'), setNotice);
  const auth = useAuth(agent.applyProfile, setNotice);

  useEffect(() => {
    agent.loadAll();
  }, [auth.token]);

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
          {auth.user ? (
            <div className="userbar">
              <span className="userbadge" title={auth.user.email}>
                {auth.user.fullName || auth.user.email} {auth.user.role === 'ADMIN' ? '· ADMIN' : ''}
              </span>
              <button type="button" className="secondary" onClick={auth.logout}>
                Sign out
              </button>
            </div>
          ) : (
            <div className="row">
              <button type="button" className="secondary" onClick={() => { auth.setAuthError(''); auth.setAuthModal('login'); }}>
                Sign in
              </button>
              <button type="button" onClick={() => { auth.setAuthError(''); auth.setAuthModal('register'); }}>
                Register
              </button>
            </div>
          )}
        </div>
      </header>

      {notice && <p className="notice">{notice}</p>}

      <nav className="tabs" aria-label="Main navigation">
        <button type="button" className={`tab ${activeTab === 'jobs' ? 'active' : ''}`} onClick={() => setActiveTab('jobs')}>
          Discovered Jobs ({agent.jobs.length})
        </button>
        <button type="button" className={`tab ${activeTab === 'websearch' ? 'active' : ''}`} onClick={() => setActiveTab('websearch')}>
          Websearch
        </button>
        <button type="button" className={`tab ${activeTab === 'jobsites' ? 'active' : ''}`} onClick={() => setActiveTab('jobsites')}>
          Public Jobsites ({agent.jobSites.length})
        </button>
        <button type="button" className={`tab ${activeTab === 'companysites' ? 'active' : ''}`} onClick={() => setActiveTab('companysites')}>
          Company Sites ({agent.companySites.length})
        </button>
        {auth.user && (
          <>
            <button type="button" className={`tab ${activeTab === 'applications' ? 'active' : ''}`} onClick={() => setActiveTab('applications')}>
              Application Tracker ({agent.apps.length})
            </button>
            <button type="button" className={`tab ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
              Candidate Profile
            </button>
          </>
        )}
      </nav>

      {auth.authModal && (
        <AuthModal
          mode={auth.authModal}
          error={auth.authError}
          onSwitchMode={(m) => { auth.setAuthError(''); auth.setAuthModal(m); }}
          onClose={() => auth.setAuthModal(null)}
          onSubmit={auth.submitAuth}
        />
      )}

      {activeTab === 'profile' && (
        <CandidateProfileTab
          user={auth.user}
          cvLength={agent.cvLength}
          preferredEmployment={agent.preferredEmployment}
          onPreferredEmploymentChange={agent.setPreferredEmployment}
          onUploadCv={agent.uploadCv}
          onSaveProfile={agent.saveProfile}
        />
      )}

      {activeTab === 'websearch' && (
        <WebsearchTab
          keywords={agent.keywords}
          locations={agent.locations}
          onKeywordsChange={agent.setKeywords}
          onLocationsChange={agent.setLocations}
          onSearch={agent.searchWeb}
          onRunWebAgent={agent.runWebAgent}
        />
      )}

      {activeTab === 'jobsites' && (
        <PublicJobsitesTab
          token={auth.token}
          user={auth.user}
          jobSites={agent.jobSites}
          canManage={auth.canManage}
          onReload={() => agent.loadAll()}
          setNotice={setNotice}
        />
      )}

      {activeTab === 'companysites' && (
        <CompanySitesTab
          token={auth.token}
          companySites={agent.companySites}
          canManage={auth.canManage}
          onReload={() => agent.loadAll()}
          setNotice={setNotice}
        />
      )}

      {activeTab === 'jobs' && (
        <DiscoveredJobsTab
          jobs={agent.jobs}
          onFilter={(kw, loc) => agent.loadAll(kw, loc)}
          onPrepare={agent.prepareApplication}
        />
      )}

      {activeTab === 'applications' && (
        <ApplicationTrackerTab
          apps={agent.apps}
          onApprove={agent.approveApplication}
          onMarkSubmitted={agent.markApplicationSubmitted}
        />
      )}

      <footer>
        Applications are never submitted automatically. Approval records your authorization; complete the actual submission on the employer's site.
      </footer>
    </main>
  );
}
