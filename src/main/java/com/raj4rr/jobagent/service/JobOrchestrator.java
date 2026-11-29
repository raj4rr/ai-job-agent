package com.raj4rr.jobagent.service;

import com.raj4rr.jobagent.domain.*;
import com.raj4rr.jobagent.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class JobOrchestrator {
    private final JobSourceClient sources;
    private final JobRepository jobs;
    private final ProfileRepository profiles;
    private final JobMatchingAgent matcher;

    public JobOrchestrator(JobSourceClient s, JobRepository j, ProfileRepository p, JobMatchingAgent m) {
        sources = s;
        jobs = j;
        profiles = p;
        matcher = m;
    }

    @Transactional
    public List<Job> search(List<String> keywords, List<String> locations) {
        List<Job> saved = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String kw : keywords)
            for (String loc : locations)
                for (Job incoming : sources.search(kw, loc)) {
                    String key = incoming.getSource() + ":" + incoming.getExternalId();
                    if (!seen.add(key)) continue;
                    if (jobs.findBySourceAndExternalId(incoming.getSource(), incoming.getExternalId()).isPresent())
                        continue;
                    profiles.findById(1L).ifPresent(p -> matcher.score(incoming, p));
                    jobs.save(incoming);
                    saved.add(incoming);
                }
        return saved;
    }
}
