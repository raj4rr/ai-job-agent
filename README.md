# AI Job Search & Application Agent MVP

Java 21 / Spring Boot 3.4 / Spring AI / PostgreSQL / React + TypeScript.

## What works in this MVP
- CV upload and text extraction for PDF, DOCX and TXT.
- Job discovery adapters for Jobicy and Arbeitnow public endpoints.
- Keyword/location search, deduplication and basic matching.
- AI-assisted job-fit notes and cover-letter drafting using Spring AI.
- Application workflow: pending approval -> approved -> marked submitted.
- Application tracker and optional four-hour scheduler.
- OpenAI and Ollama dependencies/configuration. Select the provider by configuring Spring AI model availability; set `AI_PROVIDER` for deployment convention. Spring AI auto-configuration is enabled for both providers; do not expose API keys in the frontend.

## Important source coverage
LinkedIn, Indeed, StepStone and Glassdoor are represented as future provider adapters, not scraped by this MVP. Their access is governed by platform terms, partner permissions and available APIs. Do not bypass login controls, CAPTCHAs, rate limits or access restrictions. Company career pages require per-company feeds/API adapters and an allowlist. The MVP does not claim these sites are already connected.
The current implementation searches Jobicy and Arbeitnow; results from other sources can be added by implementing `JobSourceProvider` and registering it with the orchestrator.

## Quick Start
Prerequisites: JDK 21, Maven 3.9+, Node 20+, Docker.

Simply run the automated startup script:
```bash
./start.sh
```
This script will:
1. Initialize `.env` (configured for Ollama with lightweight `qwen2.5:1.5b`).
2. Start PostgreSQL, Redis, and Ollama in Docker.
3. Automatically pull the lightweight `qwen2.5:1.5b` model into Ollama.
4. Launch the Spring Boot backend (`http://localhost:8080`) and Vite frontend (`http://localhost:5173`).

### Script Options
- `./start.sh` - Start infrastructure, pull model, and start backend & frontend locally.
- `./start.sh --infra-only` (or `-i`) - Start Docker infrastructure and pull model only (ideal for IDE development).
- `./start.sh --docker` (or `-d`) - Build and run backend within Docker Compose.
- `./start.sh --model qwen2.5:0.5b` (or `-m`) - Override with another lightweight model variant.

## Manual Run (Step-by-Step)
Prerequisites: JDK 21, Maven 3.9+, Node 20+, Docker.

1. Start infrastructure:
   ```bash
   docker compose up -d postgres redis ollama
   ```
2. Pull the lightweight Qwen model:
   ```bash
   docker compose exec ollama ollama pull qwen2.5:1.5b
   ```
3. Start backend:
   ```bash
   mvn spring-boot:run
   ```
   If using OpenAI, export `OPENAI_API_KEY` and configure `OPENAI_MODEL`. For local Ollama, configure `OLLAMA_BASE_URL=http://localhost:11434` and `OLLAMA_MODEL=qwen2.5:1.5b`.
4. Start frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173.
5. Upload your CV, search jobs, prepare a draft, review and approve it. Visit the employer link and submit there; then use **Mark submitted**.

## Docker backend
`docker compose up --build -d` builds backend and starts all services. Pull the model using `docker compose exec ollama ollama pull qwen2.5:1.5b`. The frontend currently runs separately with npm.

## API
- `POST /api/profile` JSON `{ "cvText":"...", "keywords":"Java, Spring Boot", "locations":"Germany, Switzerland", "preferredEmployment":"Full-time" }`
- `POST /api/profile/cv` multipart `file`
- `GET /api/profile`
- `POST /api/jobs/search` JSON `{ "keywords":["Java Spring Boot"], "locations":["Germany","Switzerland"] }`
- `GET /api/jobs`
- `POST /api/jobs/{id}/prepare`
- `GET /api/applications`
- `POST /api/applications/{id}/approve`
- `POST /api/applications/{id}/mark-submitted`
- `PATCH /api/applications/{id}/status` JSON `{ "status":"INTERVIEW", "notes":"..." }`

## Scheduler
Set `JOB_SCHEDULER_ENABLED=true` to run a sample search every four hours. Edit `JobSearchScheduler` to load saved preferences instead of the sample terms before production use.

## Production hardening required
- Add authentication/authorization and per-user tenant isolation before internet exposure.
- Add upload size limits, antivirus scanning, encryption at rest, retention controls and consent.
- Add resilient provider interfaces, retries, request throttling, source attribution and job expiry.
- Add proper provider selection using Spring AI `ChatModel` beans/profiles; the MVP configures both providers but leaves provider choice to runtime configuration.
- Add human review for generated CV claims and legal application answers. The app intentionally does not submit external forms itself.
- Redis is provisioned for the next stage; this MVP persists durable data in PostgreSQL and does not yet use Redis for caching/session memory.
