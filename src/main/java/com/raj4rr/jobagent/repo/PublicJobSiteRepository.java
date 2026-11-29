package com.raj4rr.jobagent.repo;

import com.raj4rr.jobagent.domain.PublicJobSite;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PublicJobSiteRepository extends JpaRepository<PublicJobSite, Long> {
    List<PublicJobSite> findAllByOrderByCreatedAtDesc();
    List<PublicJobSite> findAllByCreatedByUserIdOrderByCreatedAtDesc(Long createdByUserId);
    List<PublicJobSite> findAllByEnabledTrue();
    List<PublicJobSite> findAllByEnabledTrueAndApprovalStatus(PublicJobSite.ApprovalStatus status);
}
