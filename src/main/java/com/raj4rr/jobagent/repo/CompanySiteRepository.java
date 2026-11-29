package com.raj4rr.jobagent.repo;

import com.raj4rr.jobagent.domain.CompanySite;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CompanySiteRepository extends JpaRepository<CompanySite, Long> {
    List<CompanySite> findAllByOrderByCreatedAtDesc();
}
