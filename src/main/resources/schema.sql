CREATE TABLE IF NOT EXISTS users (
 id BIGSERIAL PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE,
 password_hash VARCHAR(500) NOT NULL, full_name VARCHAR(255),
 created_at TIMESTAMP WITH TIME ZONE, last_login_at TIMESTAMP WITH TIME ZONE
);
CREATE TABLE IF NOT EXISTS user_sessions (
 token VARCHAR(100) PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TIMESTAMP WITH TIME ZONE, expires_at TIMESTAMP WITH TIME ZONE
);
CREATE TABLE IF NOT EXISTS candidate_profile (
 id BIGSERIAL PRIMARY KEY, user_id BIGINT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 cv_text TEXT, keywords VARCHAR(4000), locations VARCHAR(2000),
 preferred_employment VARCHAR(255), updated_at TIMESTAMP WITH TIME ZONE
);
CREATE TABLE IF NOT EXISTS jobs (
 id BIGSERIAL PRIMARY KEY, source VARCHAR(100) NOT NULL, external_id VARCHAR(500) NOT NULL,
 title VARCHAR(1000) NOT NULL, company VARCHAR(500), location VARCHAR(500),
 employment_type VARCHAR(500), description TEXT, url TEXT, salary VARCHAR(500),
 posted_at TIMESTAMP WITH TIME ZONE, match_score DOUBLE PRECISION, match_reason TEXT,
 created_at TIMESTAMP WITH TIME ZONE, UNIQUE(source, external_id)
);
CREATE TABLE IF NOT EXISTS job_applications (
 id BIGSERIAL PRIMARY KEY, job_id BIGINT NOT NULL REFERENCES jobs(id),
 user_id BIGINT REFERENCES users(id) ON DELETE CASCADE, status VARCHAR(40),
 cover_letter TEXT, tailored_cv_text TEXT, created_at TIMESTAMP WITH TIME ZONE,
 submitted_at TIMESTAMP WITH TIME ZONE, notes VARCHAR(2000)
);

ALTER TABLE candidate_profile ADD COLUMN IF NOT EXISTS user_id BIGINT UNIQUE REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE jobs ALTER COLUMN description TYPE TEXT;
ALTER TABLE jobs ALTER COLUMN match_reason TYPE TEXT;
ALTER TABLE jobs ALTER COLUMN url TYPE TEXT;
ALTER TABLE candidate_profile ALTER COLUMN cv_text TYPE TEXT;
ALTER TABLE job_applications ALTER COLUMN cover_letter TYPE TEXT;
ALTER TABLE job_applications ALTER COLUMN tailored_cv_text TYPE TEXT;
CREATE SEQUENCE IF NOT EXISTS candidate_profile_id_seq;
ALTER TABLE candidate_profile ALTER COLUMN id SET DEFAULT nextval('candidate_profile_id_seq');
SELECT setval('candidate_profile_id_seq', COALESCE((SELECT MAX(id) FROM candidate_profile), 0) + 1, false);
