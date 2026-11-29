export type Job = {
  id: number;
  title: string;
  company: string;
  location: string;
  source: string;
  url: string;
  matchScore: number;
  matchReason: string;
};

export type Application = {
  id: number;
  status: string;
  coverLetter: string;
  job: Job;
};

export type User = {
  id: number;
  email: string;
  fullName: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
};

export type Profile = {
  id: number;
  cvText: string | null;
  keywords: string;
  locations: string;
  preferredEmployment: string;
};

export type PublicJobSite = {
  id: number;
  name: string;
  feedUrl: string;
  feedType: 'RSS' | 'JSON';
  approvalStatus: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  enabled: boolean;
  createdByUserId?: number | null;
};

export type CompanySite = {
  id: number;
  companyName: string;
  careersUrl: string;
  notes: string;
  enabled: boolean;
  createdByUserId?: number | null;
};

export type TabId = 'jobs' | 'websearch' | 'jobsites' | 'companysites' | 'applications' | 'profile';
