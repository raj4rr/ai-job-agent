package com.raj4rr.jobagent.repo;

import com.raj4rr.jobagent.domain.CandidateProfile;
import com.raj4rr.jobagent.domain.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProfileRepository extends JpaRepository<CandidateProfile, Long> {
    Optional<CandidateProfile> findByUser(UserAccount user);
    Optional<CandidateProfile> findByUserId(Long userId);
}
