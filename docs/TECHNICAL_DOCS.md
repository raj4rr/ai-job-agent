# Technical Documentation — AI Job Search & Application Agent

## 1. System Overview

The **AI Job Search & Application Agent** is a full-stack application built with **Java 21 / Spring Boot 3.4**, **Spring AI**, **PostgreSQL**, **Redis**, and **React + TypeScript (Vite)**. It discovers jobs from public feeds, scores them against a candidate's CV, drafts tailored cover letters using a local LLM (**Ollama `qwen2.5:1.5b`**), and tracks applications with a human-in-the-loop approval workflow.

### Tech Stack
| Layer | Technology |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 3.4.5, Spring Data JPA, Spring AI 1.0.0 |
| **AI / LLM** | Ollama (`qwen2.5:1.5b` default) or OpenAI (`gpt-4o-mini`) |
| **Database** | PostgreSQL 16 (`jobagent`) |
| **Cache / Infra** | Redis 7 (provisioned for caching/session scaling), Docker Compose |
| **Document Parsing** | Apache PDFBox 3.0.4, Apache POI 5.4.1, Jsoup 1.18.3 |
| **Frontend** | React, TypeScript, Vite 8 |

---

## 2. Architecture

```text
┌─────────────────────────┐      HTTP + Bearer Token      ┌──────────────────────────────┐
│   React + Vite UI       │ ────────────────────────────► │   Spring Boot REST API       │
│   (localhost:5173)      │                               │   (localhost:8080)           │
└─────────────────────────┘                               └──────────────┬───────────────┘
                                                                         │
                 ┌───────────────────────┬───────────────────────────────┼───────────────────────┐
                 ▼                       ▼                               ▼                       ▼
     ┌───────────────────────┐ ┌───────────────────┐         ┌───────────────────────┐ ┌──────────────────┐
     │  AuthService          │ │ WebJobSearchAgent │         │  JobMatchingAgent     │ │   PostgreSQL 16  │
     │  (PBKDF2 + Sessions)  │ │ & JobOrchestrator │         │  & AiAgentService     │ │   (jobagent)     │
     └───────────────────────┘ └─────────┬─────────┘         └───────────┬───────────┘ └──────────────────┘
                                         │                               │
                                         ▼                               ▼
                           ┌───────────────────────────┐   ┌───────────────────────────┐
                           │ Public Job Feeds          │   │ Ollama (localhost:11434)  │
                           │ (Jobicy, Remotive,        │   │ Model: qwen2.5:1.5b       │
                           │  Arbeitnow, RemoteOK, RSS)│   └───────────────────────────┘
                           └───────────────────────────┘
```

---

## 3. Database Schema

Defined in `src/main/resources/schema.sql` and JPA entities under `com.raj4rr.jobagent.domain`:

| Table | Entity | Purpose |
| :--- | :--- | :--- |
| `users` | `UserAccount` | User accounts (`email`, `password_hash`, `full_name`, `role` [`USER` \| `ADMIN`]) |
| `user_sessions` | `UserSession` | Bearer tokens (`token`, `user_id`, `expires_at` — 30-day TTL) |
| `candidate_profile` | `CandidateProfile` | Per-user CV text (`TEXT`), keywords, locations, preferred employment |
| `jobs` | `Job` | Discovered jobs (`source`, `external_id` unique pair, `description TEXT`, `match_score`, `match_reason TEXT`) |
| `job_applications` | `JobApplication` | Per-user application drafts (`PENDING_APPROVAL`, `APPROVED`, `SUBMITTED`, `REJECTED`, `INTERVIEW`, `WITHDRAWN`) |
| `public_job_sites` | `PublicJobSite` | Public RSS/JSON job feeds (`approval_status`, `enabled`, `created_by_user_id`) |
| `company_sites` | `CompanySite` | Direct company career pages (`careers_url`, `notes`, `enabled`, `created_by_user_id`) |

---

## 4. Authentication & Role-Based Access Control (RBAC)

- **Password Hashing**: `PasswordUtil` uses `PBKDF2WithHmacSHA256` (65,536 iterations, 16-byte random salt, constant-time `MessageDigest.isEqual` verification).
- **Session Management**: `AuthService` issues UUID Bearer tokens stored in `user_sessions` and sent by the frontend via `Authorization: Bearer <token>`.
- **Default Admin Account**: Seeded on startup if absent:
  - **Email**: `admin@jobagent.local`
  - **Password**: `admin123`
  - **Role**: `ADMIN`
- **Permissions**:
  - **Public Jobsites**:
    - `GET /api/jobsites`: `ADMIN` sees all configured sites; `USER` sees only sites they added.
    - `POST /api/jobsites`: `USER` submissions start as `PENDING_APPROVAL` (10–15 day review notice) and disabled; `ADMIN` submissions are auto-approved.
    - `PATCH /api/jobsites/{id}/approve`: `ADMIN` only.
    - `PUT`, `PATCH /toggle`, `DELETE`: Owner (`createdByUserId`) or `ADMIN` only.
  - **Company Sites**:
    - `GET /api/company-sites`: Visible to all; `PUT`, `PATCH /toggle`, `DELETE` restricted to owner or `ADMIN`.
  - **Application Tracker & Candidate Profile**: Scoped strictly to the authenticated user.

---

## 5. Backend Services & Agents

- **`JobOrchestrator`**: Searches Jobicy and Arbeitnow, deduplicates in-memory (`source:externalId`) and against PostgreSQL, and scores new jobs.
- **`WebJobSearchAgent`**: Autonomous web search agent querying Remotive, RemoteOK, WeWorkRemotely RSS, and all `APPROVED` + `enabled` `PublicJobSite` feeds.
- **`JobMatchingAgent`**: Computes keyword overlap scores (`10–95`) and invokes `AiAgentService` for a 2-sentence AI fit review when `score >= 36` and a CV is present.
- **`AiAgentService`**: Wraps Spring AI `ChatClient.Builder` (configured for Ollama `qwen2.5:1.5b` by default; unused OpenAI/Ollama non-chat auto-configurations are excluded in `application.yml`).
- **`CvParser`**: Extracts plain text from uploaded `.pdf`, `.docx`, and `.txt` files.

---

## 6. REST API Reference

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register user (`email`, `password`, `fullName`)
- `POST /api/auth/login` — Authenticate user and return Bearer token
- `GET /api/auth/me` — Return current user and profile
- `POST /api/auth/logout` — Invalidate current session token

### Profile & Jobs (`/api`)
- `GET /api/profile` — Get current user's profile
- `POST /api/profile` — Update keywords, locations, preferred employment, or CV text
- `POST /api/profile/cv` — Upload CV (`multipart/form-data` `file`)
- `GET /api/jobs?keywords=...&locations=...` — List/filter all stored jobs (no 200-row cap)
- `POST /api/jobs/search` — Run `JobOrchestrator` search
- `POST /api/agents/web-search` — Run `WebJobSearchAgent` across public feeds
- `POST /api/jobs/{id}/prepare` — Generate AI cover letter draft (`PENDING_APPROVAL`)

### Applications (`/api/applications`)
- `GET /api/applications` — List current user's applications
- `POST /api/applications/{id}/approve` — Approve draft (`APPROVED`)
- `POST /api/applications/{id}/mark-submitted` — Mark as `SUBMITTED`
- `PATCH /api/applications/{id}/status` — Update status and notes

### Public Jobsites (`/api/jobsites`) & Company Sites (`/api/company-sites`)
- `GET /api/jobsites` | `POST /api/jobsites` | `PUT /api/jobsites/{id}` | `DELETE /api/jobsites/{id}`
- `PATCH /api/jobsites/{id}/approve` | `PATCH /api/jobsites/{id}/toggle`
- `GET /api/jobsites/inspect?url=...` — Auto-detect RSS/JSON feed type and title
- `POST /api/jobsites/seed-defaults` — Seed 100 worldwide public job feeds
- `GET /api/company-sites` | `POST /api/company-sites` | `PUT /api/company-sites/{id}` | `PATCH /api/company-sites/{id}/toggle` | `DELETE /api/company-sites/{id}`

---

## 7. Frontend Architecture (`frontend/src/`)

- **`types.ts`**: Shared TypeScript interfaces (`Job`, `Application`, `User`, `Profile`, `PublicJobSite`, `CompanySite`, `TabId`).
- **`services/api.ts`**: Centralized `fetch` wrapper attaching `Authorization: Bearer <token>`.
- **`hooks/useAuth.ts`**: Manages session token in `localStorage`, login/register/logout, and `canManage()`.
- **`hooks/useJobAgent.ts`**: Manages jobs, applications, profile, public jobsites, and company sites state.
- **`components/`**:
  - `AuthModal.tsx` — Accessible login/registration dialog
  - `DiscoveredJobsTab.tsx` — Local keyword/location search + 20-item infinite scroll pagination
  - `WebsearchTab.tsx` — Websearch & Web Search Agent triggers
  - `PublicJobsitesTab.tsx` — Feed URL inspector (RSS/JSON auto-fill), 10–15 day approval notice, admin/owner actions
  - `CompanySitesTab.tsx` — Direct company career page tracker
  - `ApplicationTrackerTab.tsx` — Cover letter review, approval, and submission tracking
  - `CandidateProfileTab.tsx` — CV upload and employment preferences

---

## 8. Startup & Operations

Run the automated startup script:
```bash
./start.sh
```
- `./start.sh` — Starts PostgreSQL, Redis, and Ollama in Docker, migrates column types, pulls `qwen2.5:1.5b`, and runs the Spring Boot backend (`:8080`) and Vite frontend (`:5173`).
- `./start.sh -i` — Starts Docker infrastructure and pulls the model only.
- `./start.sh -d` — Runs the full backend inside Docker Compose.
