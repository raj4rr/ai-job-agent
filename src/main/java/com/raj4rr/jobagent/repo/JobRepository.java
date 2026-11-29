package com.raj4rr.jobagent.repo;
import com.raj4rr.jobagent.domain.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface JobRepository extends JpaRepository<Job,Long> {
 Optional<Job> findBySourceAndExternalId(String source,String externalId);
 List<Job> findTop200ByOrderByCreatedAtDesc();
}
