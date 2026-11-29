package com.raj4rr.jobagent.service;

import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class SourceCoverage {
    public List<String> configuredSources() {
        return List.of("Jobicy", "Arbeitnow");
    }

    public List<String> plannedAdapters() {
        return List.of("LinkedIn (authorized access only)", "Indeed (partner/API access)", "StepStone (approved feed/API)", "Glassdoor (authorized access)", "Company career pages (per-site adapter)");
    }
}
