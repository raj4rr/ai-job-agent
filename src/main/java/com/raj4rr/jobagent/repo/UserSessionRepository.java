package com.raj4rr.jobagent.repo;

import com.raj4rr.jobagent.domain.UserAccount;
import com.raj4rr.jobagent.domain.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, String> {
    Optional<UserSession> findByTokenAndExpiresAtAfter(String token, Instant now);

    @Modifying
    @Transactional
    void deleteByToken(String token);

    @Modifying
    @Transactional
    void deleteByUser(UserAccount user);
}
