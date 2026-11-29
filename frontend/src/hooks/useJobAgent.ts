import { useState } from 'react';
import { api } from '../services/api';
import { Application, CompanySite, Job, Profile, PublicJobSite } from '../types';

export function useJobAgent(token: string | null, setNotice: (msg: string) => void) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [jobSites, setJobSites] = useState<PublicJobSite[]>([]);
  const [companySites, setCompanySites] = useState<CompanySite[]>([]);
  const [keywords, setKeywords] = useState('Java Spring Boot, AI Engineer');
  const [locations, setLocations] = useState('Germany, Switzerland, France');
  const [preferredEmployment, setPreferredEmployment] = useState('Full-time,Contract');
  const [cvLength, setCvLength] = useState<number>(0);

  function applyProfile(p: Profile | null) {
    if (!p) return;
    if (p.keywords) setKeywords(p.keywords);
    if (p.locations) setLocations(p.locations);
    if (p.preferredEmployment) setPreferredEmployment(p.preferredEmployment);
    setCvLength(p.cvText ? p.cvText.length : 0);
  }

  async function loadAll(localKw = '', localLoc = '') {
    try {
      const [jobsData, appsData, profData, sitesData, companyData] = await Promise.all([
        api.getJobs(token, localKw, localLoc),
        api.getApplications(token),
        api.getProfile(token),
        api.getJobSites(token),
        api.getCompanySites(token),
      ]);
      if (jobsData) setJobs(jobsData);
      if (appsData) setApps(appsData);
      if (profData) applyProfile(profData);
      if (sitesData) setJobSites(sitesData);
      if (companyData) setCompanySites(companyData);
    } catch {
      setNotice('Backend not reachable. Start the Spring Boot service on port 8080.');
    }
  }

  async function searchWeb() {
    const kwList = keywords.split(',').map((x) => x.trim()).filter(Boolean);
    const locList = locations.split(',').map((x) => x.trim()).filter(Boolean);
    const r = await api.searchJobs(token, kwList, locList);
    setNotice(r.ok ? 'Search completed' : 'Search failed');
    loadAll();
  }

  async function runWebAgent() {
    setNotice('Web Search Agent running...');
    const kwList = keywords.split(',').map((x) => x.trim()).filter(Boolean);
    const locList = locations.split(',').map((x) => x.trim()).filter(Boolean);
    const r = await api.runWebAgent(token, kwList, locList, preferredEmployment);
    if (r.ok) {
      const res = await r.json();
      setNotice(`Web Agent fetched ${res.fetched} jobs and saved ${res.saved} new matches.`);
      loadAll();
    } else {
      setNotice('Web Search Agent failed');
    }
  }

  async function saveProfile() {
    const res = await api.saveProfile(token, { keywords, locations, preferredEmployment });
    if (res.ok) {
      applyProfile(await res.json());
      setNotice('Profile preferences saved');
    } else {
      setNotice('Failed to save profile');
    }
  }

  async function uploadCv(file: File) {
    const r = await api.uploadCv(token, file);
    if (r.ok) {
      const data = await r.json();
      setCvLength(Number(data.characters || 0));
      setNotice('CV uploaded and parsed');
    } else {
      setNotice('CV upload failed');
    }
  }

  async function prepareApplication(jobId: number) {
    const r = await api.prepareApplication(token, jobId);
    if (r.ok) {
      setNotice('Application draft created; review it below.');
      loadAll();
    } else {
      setNotice('Could not prepare draft. Make sure you have uploaded a CV.');
    }
  }

  async function approveApplication(appId: number) {
    await api.approveApplication(token, appId);
    setNotice('Draft approved. Submit it on the employer website, then mark it submitted here.');
    loadAll();
  }

  async function markApplicationSubmitted(appId: number) {
    await api.markApplicationSubmitted(token, appId);
    loadAll();
  }

  return {
    jobs,
    apps,
    jobSites,
    companySites,
    keywords,
    setKeywords,
    locations,
    setLocations,
    preferredEmployment,
    setPreferredEmployment,
    cvLength,
    applyProfile,
    loadAll,
    searchWeb,
    runWebAgent,
    saveProfile,
    uploadCv,
    prepareApplication,
    approveApplication,
    markApplicationSubmitted,
  };
}
