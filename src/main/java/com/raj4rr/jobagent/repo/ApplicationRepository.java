package com.raj4rr.jobagent.repo;
import com.raj4rr.jobagent.domain.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface ApplicationRepository extends JpaRepository<JobApplication,Long> {
 List<JobApplication> findAllByOrderByCreatedAtDesc();
}
