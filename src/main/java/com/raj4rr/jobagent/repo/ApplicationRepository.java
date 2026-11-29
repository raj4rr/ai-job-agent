package com.raj4rr.jobagent.repo;

import com.raj4rr.jobagent.domain.JobApplication;
import com.raj4rr.jobagent.domain.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findAllByOrderByCreatedAtDesc();
    List<JobApplication> findAllByUserOrderByCreatedAtDesc(UserAccount user);
    List<JobApplication> findAllByUserIdOrUserIsNullOrderByCreatedAtDesc(Long userId);
}
