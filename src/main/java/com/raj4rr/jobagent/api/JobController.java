package com.raj4rr.jobagent.api;

import com.raj4rr.jobagent.domain.*;
import com.raj4rr.jobagent.repo.*;
import com.raj4rr.jobagent.service.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class JobController {
    private final JobRepository jobs;
    private final ProfileRepository profiles;
    private final ApplicationRepository apps;
    private final CvParser parser;
    private final JobOrchestrator orchestrator;
    private final AiAgentService ai;
    private final AuthService authService;
    private final WebJobSearchAgent webAgent;

    public JobController(
            JobRepository j,
            ProfileRepository p,
            ApplicationRepository a,
            CvParser cp,
            JobOrchestrator o,
            AiAgentService ai,
            AuthService authService,
            WebJobSearchAgent webAgent) {
        this.jobs = j;
        this.profiles = p;
        this.apps = a;
        this.parser = cp;
        this.orchestrator = o;
        this.ai = ai;
        this.authService = authService;
        this.webAgent = webAgent;
    }

    @PostMapping("/profile")
    public CandidateProfile profile(
            @Valid @RequestBody ApiDtos.ProfileUpdateRequest r,
            HttpServletRequest request) {
        Optional<UserAccount> userOpt = authService.resolveUser(request);
        CandidateProfile p = authService.getEffectiveProfile(userOpt);
        if (r.cvText() != null) p.setCvText(r.cvText());
        if (r.keywords() != null) p.setKeywords(r.keywords());
        if (r.locations() != null) p.setLocations(r.locations());
        if (r.preferredEmployment() != null) p.setPreferredEmployment(r.preferredEmployment());
        return profiles.save(p);
    }

    @PostMapping(value = "/profile/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(
            @RequestParam("file") MultipartFile f,
            HttpServletRequest request) throws Exception {
        String text = parser.parse(f);
        Optional<UserAccount> userOpt = authService.resolveUser(request);
        CandidateProfile p = authService.getEffectiveProfile(userOpt);
        p.setCvText(text);
        profiles.save(p);
        return Map.of("message", "CV parsed and stored", "characters", String.valueOf(text.length()));
    }

    @GetMapping("/profile")
    public CandidateProfile getProfile(HttpServletRequest request) {
        Optional<UserAccount> userOpt = authService.resolveUser(request);
        return authService.getEffectiveProfile(userOpt);
    }

    @PostMapping("/jobs/search")
    public List<Job> search(@Valid @RequestBody ApiDtos.SearchRequest r) {
        return orchestrator.search(r.keywords(), r.locations());
    }

    @PostMapping("/agents/web-search")
    public WebJobSearchAgent.AgentResult runWebAgent(
            @RequestBody WebJobSearchAgent.SearchCriteria criteria,
            HttpServletRequest request) {
        CandidateProfile profile = authService.getEffectiveProfile(authService.resolveUser(request));
        return webAgent.searchAndSave(criteria, profile);
    }

    @GetMapping("/jobs")
    public List<Job> allJobs(
            @RequestParam(required = false) String keywords,
            @RequestParam(required = false) String locations) {
        List<Job> all = jobs.findAllByOrderByCreatedAtDesc();
        boolean hasKw = keywords != null && !keywords.isBlank();
        boolean hasLoc = locations != null && !locations.isBlank();
        if (!hasKw && !hasLoc) {
            return all;
        }
        List<String> kwTerms = hasKw
                ? Arrays.stream(keywords.toLowerCase().split("[,;]+")).map(String::trim).filter(s -> !s.isEmpty()).toList()
                : List.of();
        List<String> locTerms = hasLoc
                ? Arrays.stream(locations.toLowerCase().split("[,;]+")).map(String::trim).filter(s -> !s.isEmpty()).toList()
                : List.of();

        return all.stream().filter(j -> {
            if (!kwTerms.isEmpty()) {
                String haystack = (
                        (j.getTitle() == null ? "" : j.getTitle()) + " " +
                        (j.getCompany() == null ? "" : j.getCompany()) + " " +
                        (j.getDescription() == null ? "" : j.getDescription()) + " " +
                        (j.getSource() == null ? "" : j.getSource())
                ).toLowerCase();
                boolean kwMatch = kwTerms.stream().anyMatch(haystack::contains);
                if (!kwMatch) return false;
            }
            if (!locTerms.isEmpty()) {
                String loc = j.getLocation() == null ? "" : j.getLocation().toLowerCase();
                boolean locMatch = locTerms.stream().anyMatch(loc::contains);
                if (!locMatch) return false;
            }
            return true;
        }).toList();
    }

    @PostMapping("/jobs/{id}/prepare")
    public JobApplication prepare(@PathVariable Long id, HttpServletRequest request) {
        Job j = jobs.findById(id).orElseThrow();
        Optional<UserAccount> userOpt = authService.resolveUser(request);
        CandidateProfile p = authService.getEffectiveProfile(userOpt);
        if (p.getCvText() == null || p.getCvText().isBlank()) {
            throw new IllegalStateException("Upload a CV first");
        }
        JobApplication a = new JobApplication();
        a.setJob(j);
        userOpt.ifPresent(a::setUser);
        String prompt = "Write a tailored cover letter. Use only the candidate facts supplied; do not invent experience. CV:\n"
                + p.getCvText() + "\nJOB:\n" + j.getTitle() + " at " + j.getCompany() + "\n" + j.getDescription();
        a.setCoverLetter(ai.generate("ollama", prompt));
        a.setTailoredCvText(p.getCvText());
        return apps.save(a);
    }

    @GetMapping("/applications")
    public List<JobApplication> applications(HttpServletRequest request) {
        Optional<UserAccount> userOpt = authService.resolveUser(request);
        if (userOpt.isPresent()) {
            return apps.findAllByUserOrderByCreatedAtDesc(userOpt.get());
        }
        return apps.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping("/applications/{id}/approve")
    public JobApplication approve(@PathVariable Long id) {
        JobApplication a = apps.findById(id).orElseThrow();
        if (a.getStatus() != JobApplication.Status.PENDING_APPROVAL) {
            throw new IllegalStateException("Only pending applications can be approved");
        }
        a.setStatus(JobApplication.Status.APPROVED);
        return apps.save(a);
    }

    @PostMapping("/applications/{id}/mark-submitted")
    public JobApplication submitted(@PathVariable Long id) {
        JobApplication a = apps.findById(id).orElseThrow();
        if (a.getStatus() != JobApplication.Status.APPROVED) {
            throw new IllegalStateException("Approve before marking submitted");
        }
        a.setStatus(JobApplication.Status.SUBMITTED);
        a.setSubmittedAt(Instant.now());
        return apps.save(a);
    }

    @PatchMapping("/applications/{id}/status")
    public JobApplication status(@PathVariable Long id, @Valid @RequestBody ApiDtos.StatusRequest r) {
        JobApplication a = apps.findById(id).orElseThrow();
        a.setStatus(JobApplication.Status.valueOf(r.status().toUpperCase()));
        a.setNotes(r.notes());
        return apps.save(a);
    }
}
