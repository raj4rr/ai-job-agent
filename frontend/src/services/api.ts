import { Application, CompanySite, Job, Profile, PublicJobSite } from '../types';

const API = 'http://localhost:8080/api';

function authHeaders(token: string | null, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export const api = {
  async login(email: string, password: string) {
    return fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  },

  async register(email: string, password: string, fullName: string) {
    return fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, fullName }),
    });
  },

  async me(token: string) {
    return fetch(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async logout(token: string) {
    return fetch(`${API}/auth/logout`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  async getJobs(token: string | null, keywords = '', locations = ''): Promise<Job[] | null> {
    const params = new URLSearchParams();
    if (keywords.trim()) params.set('keywords', keywords.trim());
    if (locations.trim()) params.set('locations', locations.trim());
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API}/jobs${query}`, { headers: authHeaders(token) });
    return res.ok ? res.json() : null;
  },

  async searchJobs(token: string | null, keywords: string[], locations: string[]) {
    return fetch(`${API}/jobs/search`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ keywords, locations }),
    });
  },

  async runWebAgent(token: string | null, keywords: string[], locations: string[], employmentType: string) {
    return fetch(`${API}/agents/web-search`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ keywords, locations, employmentType }),
    });
  },

  async getApplications(token: string | null): Promise<Application[] | null> {
    const res = await fetch(`${API}/applications`, { headers: authHeaders(token) });
    return res.ok ? res.json() : null;
  },

  async prepareApplication(token: string | null, jobId: number) {
    return fetch(`${API}/jobs/${jobId}/prepare`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  async approveApplication(token: string | null, appId: number) {
    return fetch(`${API}/applications/${appId}/approve`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  async markApplicationSubmitted(token: string | null, appId: number) {
    return fetch(`${API}/applications/${appId}/mark-submitted`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  async getProfile(token: string | null): Promise<Profile | null> {
    const res = await fetch(`${API}/profile`, { headers: authHeaders(token) });
    return res.ok ? res.json() : null;
  },

  async saveProfile(token: string | null, data: { keywords: string; locations: string; preferredEmployment: string }) {
    return fetch(`${API}/profile`, {
      method: 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
  },

  async uploadCv(token: string | null, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return fetch(`${API}/profile/cv`, {
      method: 'POST',
      headers: authHeaders(token),
      body: formData,
    });
  },

  async getJobSites(token: string | null): Promise<PublicJobSite[] | null> {
    const res = await fetch(`${API}/jobsites`, { headers: authHeaders(token) });
    return res.ok ? res.json() : null;
  },

  async inspectJobSite(token: string | null, url: string) {
    return fetch(`${API}/jobsites/inspect?url=${encodeURIComponent(url)}`, {
      headers: authHeaders(token),
    });
  },

  async saveJobSite(
    token: string | null,
    id: number | null,
    data: { name: string; feedUrl: string; feedType: 'RSS' | 'JSON' }
  ) {
    const url = id !== null ? `${API}/jobsites/${id}` : `${API}/jobsites`;
    return fetch(url, {
      method: id !== null ? 'PUT' : 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
  },

  async approveJobSite(token: string | null, id: number) {
    return fetch(`${API}/jobsites/${id}/approve`, { method: 'PATCH', headers: authHeaders(token) });
  },

  async toggleJobSite(token: string | null, id: number) {
    return fetch(`${API}/jobsites/${id}/toggle`, { method: 'PATCH', headers: authHeaders(token) });
  },

  async deleteJobSite(token: string | null, id: number) {
    return fetch(`${API}/jobsites/${id}`, { method: 'DELETE', headers: authHeaders(token) });
  },

  async seedDefaultJobSites(token: string | null) {
    return fetch(`${API}/jobsites/seed-defaults`, { method: 'POST', headers: authHeaders(token) });
  },

  async getCompanySites(token: string | null): Promise<CompanySite[] | null> {
    const res = await fetch(`${API}/company-sites`, { headers: authHeaders(token) });
    return res.ok ? res.json() : null;
  },

  async saveCompanySite(
    token: string | null,
    id: number | null,
    data: { companyName: string; careersUrl: string; notes: string }
  ) {
    const url = id !== null ? `${API}/company-sites/${id}` : `${API}/company-sites`;
    return fetch(url, {
      method: id !== null ? 'PUT' : 'POST',
      headers: authHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(data),
    });
  },

  async toggleCompanySite(token: string | null, id: number) {
    return fetch(`${API}/company-sites/${id}/toggle`, { method: 'PATCH', headers: authHeaders(token) });
  },

  async deleteCompanySite(token: string | null, id: number) {
    return fetch(`${API}/company-sites/${id}`, { method: 'DELETE', headers: authHeaders(token) });
  },
};
