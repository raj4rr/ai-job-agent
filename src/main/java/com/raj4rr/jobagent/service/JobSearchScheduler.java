package com.raj4rr.jobagent.service;

import com.raj4rr.jobagent.api.ApiDtos;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;

import java.util.List;

@Component
public class JobSearchScheduler {
    private final JobOrchestrator orchestrator;
    @Value("${app.scheduler.enabled:false}")
    private boolean enabled;

    public JobSearchScheduler(JobOrchestrator o) {
        orchestrator = o;
    }

    @Scheduled(cron = "${app.scheduler.cron:0 0 */4 * * *}")
    public void run() {
        if (enabled)
            orchestrator.search(List.of("Java Spring Boot", "AI Engineer"), List.of("Germany", "Switzerland", "France"));
    }
}
