CREATE TABLE IF NOT EXISTS candidate_profile (
 id BIGINT PRIMARY KEY, cv_text TEXT, keywords VARCHAR(4000), locations VARCHAR(2000),
 preferred_employment VARCHAR(255), updated_at TIMESTAMP WITH TIME ZONE
);
CREATE TABLE IF NOT EXISTS jobs (
 id BIGSERIAL PRIMARY KEY, source VARCHAR(100) NOT NULL, external_id VARCHAR(500) NOT NULL,
 title VARCHAR(1000) NOT NULL, company VARCHAR(500), location VARCHAR(500),
 employment_type VARCHAR(500), description TEXT, url VARCHAR(2000), salary VARCHAR(500),
 posted_at TIMESTAMP WITH TIME ZONE, match_score DOUBLE PRECISION, match_reason VARCHAR(3000),
 created_at TIMESTAMP WITH TIME ZONE, UNIQUE(source, external_id)
);
CREATE TABLE IF NOT EXISTS job_applications (
 id BIGSERIAL PRIMARY KEY, job_id BIGINT NOT NULL REFERENCES jobs(id), status VARCHAR(40),
 cover_letter TEXT, tailored_cv_text TEXT, created_at TIMESTAMP WITH TIME ZONE,
 submitted_at TIMESTAMP WITH TIME ZONE, notes VARCHAR(2000)
);
