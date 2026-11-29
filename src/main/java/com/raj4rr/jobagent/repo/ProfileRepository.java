package com.raj4rr.jobagent.repo;
import com.raj4rr.jobagent.domain.CandidateProfile;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ProfileRepository extends JpaRepository<CandidateProfile,Long> {}
