#!/usr/bin/env bash
# ==============================================================================
# start.sh - Start AI Job Agent with lightweight Qwen model
# ==============================================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Load .env if present, otherwise copy from .env.example
if [ -f .env ]; then
  set -a
  source .env
  set +a
elif [ -f .env.example ]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
  set -a
  source .env
  set +a
fi

# Configure default lightweight Qwen model (qwen2.5:1.5b)
export OLLAMA_MODEL="${OLLAMA_MODEL:-qwen2.5:1.5b}"
export AI_PROVIDER="${AI_PROVIDER:-ollama}"
export OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://localhost:11434}"

MODE="full"
while [ $# -gt 0 ]; do
  case "$1" in
    -i|--infra-only)
      MODE="infra"
      shift
      ;;
    -d|--docker)
      MODE="docker"
      shift
      ;;
    -m|--model)
      export OLLAMA_MODEL="$2"
      shift 2
      ;;
    -h|--help)
      echo "Usage: ./start.sh [options]"
      echo ""
      echo "Options:"
      echo "  (no args)           Start infrastructure (Docker), pull model, and run backend & frontend"
      echo "  -i, --infra-only    Start Docker infrastructure (Postgres, Redis, Ollama) and pull model only"
      echo "  -d, --docker        Start full Docker Compose stack (including backend in container)"
      echo "  -m, --model <name>  Specify Ollama model (default: qwen2.5:1.5b)"
      echo "  -h, --help          Show this help message"
      echo ""
      echo "Environment variables:"
      echo "  OLLAMA_MODEL        Ollama model to use (default: qwen2.5:1.5b)"
      echo "  AI_PROVIDER         AI provider: 'ollama' or 'openai' (default: ollama)"
      echo "  OPENAI_API_KEY      OpenAI API key (if using OpenAI)"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      echo "Run './start.sh --help' for usage."
      exit 1
      ;;
  esac
done

echo "=========================================================="
echo " Starting AI Job Agent"
echo " Model:       $OLLAMA_MODEL (Lightweight Qwen)"
echo " AI Provider: $AI_PROVIDER"
echo " Mode:        $MODE"
echo "=========================================================="

# 1. Start Docker services
if [ "$MODE" == "docker" ]; then
  echo "Starting all services via Docker Compose..."
  docker compose up --build -d
else
  echo "Starting infrastructure containers (postgres, redis, ollama)..."
  docker compose up -d postgres redis ollama
fi

# Ensure PostgreSQL column types are updated to TEXT for long job descriptions
docker compose exec -T postgres psql -U jobagent -d jobagent -c "
  ALTER TABLE IF EXISTS jobs ALTER COLUMN description TYPE TEXT;
  ALTER TABLE IF EXISTS jobs ALTER COLUMN match_reason TYPE TEXT;
  ALTER TABLE IF EXISTS jobs ALTER COLUMN url TYPE TEXT;
  ALTER TABLE IF EXISTS candidate_profile ALTER COLUMN cv_text TYPE TEXT;
  ALTER TABLE IF EXISTS job_applications ALTER COLUMN cover_letter TYPE TEXT;
  ALTER TABLE IF EXISTS job_applications ALTER COLUMN tailored_cv_text TYPE TEXT;
  CREATE SEQUENCE IF NOT EXISTS candidate_profile_id_seq;
  ALTER TABLE IF EXISTS candidate_profile ALTER COLUMN id SET DEFAULT nextval('candidate_profile_id_seq');
  SELECT setval('candidate_profile_id_seq', COALESCE((SELECT MAX(id) FROM candidate_profile), 0) + 1, false);
" >/dev/null 2>&1 || true

# 2. Wait for Ollama service to become responsive
echo "Waiting for Ollama to be ready..."
RETRIES=30
OLLAMA_READY=0
while [ $RETRIES -gt 0 ]; do
  if curl -s -f "${OLLAMA_BASE_URL}/api/tags" > /dev/null 2>&1; then
    OLLAMA_READY=1
    break
  fi
  sleep 1
  RETRIES=$((RETRIES - 1))
done

if [ $OLLAMA_READY -eq 1 ]; then
  echo "Ollama is ready."
else
  echo "Warning: Ollama didn't respond within 30s at ${OLLAMA_BASE_URL}. Checking container directly..."
fi

# 3. Pull lightweight Qwen model
echo "Checking model '$OLLAMA_MODEL' in Ollama..."
MODEL_EXISTS=$(docker compose exec -T ollama ollama list 2>/dev/null | grep -F "${OLLAMA_MODEL}" || true)

if [ -n "$MODEL_EXISTS" ]; then
  echo "Model '$OLLAMA_MODEL' is already available in Ollama."
else
  echo "Pulling lightweight model '$OLLAMA_MODEL' into Ollama (download size ~1 GB)..."
  docker compose exec -T ollama ollama pull "$OLLAMA_MODEL"
  echo "Model '$OLLAMA_MODEL' pulled successfully!"
fi

if [ "$MODE" == "infra" ]; then
  echo ""
  echo "Infrastructure and model are ready!"
  echo "You can now run:"
  echo "  - Backend:  mvn spring-boot:run"
  echo "  - Frontend: cd frontend && npm run dev"
  exit 0
fi

if [ "$MODE" == "docker" ]; then
  echo ""
  echo "=========================================================="
  echo " Full Docker stack started!"
  echo " Backend:  http://localhost:8080"
  echo " Ollama:   http://localhost:11434"
  echo " Database: localhost:5432"
  echo "=========================================================="
  echo "To start the frontend:"
  echo "  cd frontend && npm install && npm run dev"
  echo "Or check logs with: docker compose logs -f"
  exit 0
fi

# 4. Mode: full local backend + frontend
BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo ""
  echo "Shutting down local services..."
  if [ -n "$FRONTEND_PID" ] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [ -n "$BACKEND_PID" ] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  echo "Local services stopped. (Docker containers are still running. Run 'docker compose down' to stop them)."
  exit 0
}

trap cleanup INT TERM EXIT

# Ensure frontend dependencies are installed
if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  (cd frontend && npm install)
fi

echo "Starting Backend (Spring Boot)..."
mvn spring-boot:run &
BACKEND_PID=$!

echo "Waiting for Backend to start on port 8080..."
BACKEND_RETRIES=45
while [ $BACKEND_RETRIES -gt 0 ]; do
  if curl -s -f "http://localhost:8080/actuator/health" > /dev/null 2>&1 || curl -s -f "http://localhost:8080/api/jobs" > /dev/null 2>&1; then
    echo "Backend is ready on http://localhost:8080."
    break
  fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo "Backend process exited unexpectedly. Check console output."
    exit 1
  fi
  sleep 1
  BACKEND_RETRIES=$((BACKEND_RETRIES - 1))
done

echo "Starting Frontend (Vite)..."
(cd frontend && npm run dev) &
FRONTEND_PID=$!

echo ""
echo "=========================================================="
echo " AI Job Agent is running!"
echo " UI:       http://localhost:5173"
echo " API:      http://localhost:8080"
echo " Model:    $OLLAMA_MODEL (Ollama)"
echo " Press Ctrl+C to stop backend & frontend"
echo "=========================================================="

wait
