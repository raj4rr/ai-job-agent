package com.raj4rr.jobagent.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.raj4rr.jobagent.domain.CandidateProfile;
import com.raj4rr.jobagent.domain.Job;
import com.raj4rr.jobagent.domain.PublicJobSite;
import com.raj4rr.jobagent.repo.JobRepository;
import com.raj4rr.jobagent.repo.PublicJobSiteRepository;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.parser.Parser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

/**
 * Autonomous web job search agent that queries permitted public web job feeds,
 * filters by user criteria, scores against the candidate profile, and persists new jobs.
 */
@Service
public class WebJobSearchAgent {
    private static final Logger log = LoggerFactory.getLogger(WebJobSearchAgent.class);

    private final RestClient http = RestClient.create();
    private final ObjectMapper mapper = new ObjectMapper();
    private final JobRepository jobs;
    private final JobMatchingAgent matcher;
    private final PublicJobSiteRepository jobSites;

    public WebJobSearchAgent(JobRepository jobs, JobMatchingAgent matcher, PublicJobSiteRepository jobSites) {
        this.jobs = jobs;
        this.matcher = matcher;
        this.jobSites = jobSites;
    }

    public record SearchCriteria(List<String> keywords, List<String> locations, String employmentType) {
    }

    public record AgentResult(int fetched, int saved, Map<String, Integer> bySource, List<Job> jobs) {
    }

    @Transactional
    public AgentResult searchAndSave(SearchCriteria criteria, CandidateProfile profile) {
        List<String> keywords = criteria.keywords() == null || criteria.keywords().isEmpty()
                ? List.of("Java", "Spring Boot")
                : criteria.keywords();
        List<String> locations = criteria.locations() == null
                ? List.of()
                : criteria.locations();
        String empFilter = criteria.employmentType() == null ? "" : criteria.employmentType().trim().toLowerCase();

        List<Job> candidates = new ArrayList<>();
        for (String kw : keywords) {
            fetchRemotive(kw, candidates);
            fetchRemoteOk(kw, candidates);
        }
        fetchWeWorkRemotely(keywords, candidates);
        for (PublicJobSite site : jobSites.findAllByEnabledTrueAndApprovalStatus(PublicJobSite.ApprovalStatus.APPROVED)) {
            fetchCustomSite(site, keywords, candidates);
        }

        List<Job> savedJobs = new ArrayList<>();
        Map<String, Integer> bySource = new LinkedHashMap<>();
        Set<String> seen = new HashSet<>();

        for (Job job : candidates) {
            String key = job.getSource() + ":" + job.getExternalId();
            if (!seen.add(key)) continue;
            if (!matchesLocation(job.getLocation(), locations)) continue;
            if (!empFilter.isBlank() && job.getEmploymentType() != null
                    && !job.getEmploymentType().toLowerCase().contains(empFilter)) {
                continue;
            }
            if (jobs.findBySourceAndExternalId(job.getSource(), job.getExternalId()).isPresent()) {
                continue;
            }
            if (profile != null) {
                matcher.score(job, profile);
            }
            Job persisted = jobs.save(job);
            savedJobs.add(persisted);
            bySource.merge(persisted.getSource(), 1, Integer::sum);
        }

        return new AgentResult(candidates.size(), savedJobs.size(), bySource, savedJobs);
    }

    private void fetchRemotive(String kw, List<Job> out) {
        try {
            String url = "https://remotive.com/api/remote-jobs?limit=30&search=" + enc(kw);
            String body = http.get().uri(url).retrieve().body(String.class);
            if (body == null) return;
            JsonNode root = mapper.readTree(body);
            for (JsonNode n : root.path("jobs")) {
                Job j = new Job();
                j.setSource("remotive");
                j.setExternalId(n.path("id").asText());
                j.setTitle(n.path("title").asText());
                j.setCompany(n.path("company_name").asText());
                j.setLocation(n.path("candidate_required_location").asText("Remote"));
                j.setEmploymentType(n.path("job_type").asText(""));
                j.setDescription(n.path("description").asText(""));
                j.setUrl(n.path("url").asText(""));
                j.setSalary(n.path("salary").asText(""));
                j.setPostedAt(Instant.now());
                out.add(j);
            }
        } catch (Exception e) {
            log.warn("Remotive fetch failed for '{}': {}", kw, e.getMessage());
        }
    }

    private void fetchRemoteOk(String kw, List<Job> out) {
        try {
            String tag = kw.toLowerCase().replaceAll("[^a-z0-9]+", "-");
            String url = "https://remoteok.com/api?tag=" + enc(tag);
            String body = http.get().uri(url)
                    .header("User-Agent", "ai-job-agent/0.1")
                    .retrieve().body(String.class);
            if (body == null) return;
            JsonNode root = mapper.readTree(body);
            if (!root.isArray()) return;
            for (JsonNode n : root) {
                if (!n.has("id") || !n.has("position")) continue;
                Job j = new Job();
                j.setSource("remoteok");
                j.setExternalId(n.path("id").asText());
                j.setTitle(n.path("position").asText());
                j.setCompany(n.path("company").asText());
                j.setLocation(n.path("location").asText("Remote"));
                j.setEmploymentType(n.path("tags").toString());
                j.setDescription(n.path("description").asText(""));
                j.setUrl(n.path("url").asText(""));
                j.setPostedAt(Instant.now());
                out.add(j);
            }
        } catch (Exception e) {
            log.warn("RemoteOK fetch failed for '{}': {}", kw, e.getMessage());
        }
    }

    private void fetchWeWorkRemotely(List<String> keywords, List<Job> out) {
        try {
            String xml = http.get().uri("https://weworkremotely.com/remote-jobs.rss")
                    .retrieve().body(String.class);
            if (xml == null) return;
            Document doc = Jsoup.parse(xml, "", Parser.xmlParser());
            for (Element item : doc.select("item")) {
                String title = item.selectFirst("title") != null ? item.selectFirst("title").text() : "";
                String desc = item.selectFirst("description") != null ? item.selectFirst("description").text() : "";
                String link = item.selectFirst("link") != null ? item.selectFirst("link").text() : "";
                String guid = item.selectFirst("guid") != null ? item.selectFirst("guid").text() : link;
                if (!matchesAnyKeyword(title + " " + desc, keywords)) continue;

                Job j = new Job();
                j.setSource("weworkremotely");
                j.setExternalId(String.valueOf(guid.hashCode()));
                j.setTitle(title);
                j.setCompany("WeWorkRemotely");
                j.setLocation("Remote");
                j.setDescription(desc);
                j.setUrl(link);
                j.setPostedAt(Instant.now());
                out.add(j);
            }
        } catch (Exception e) {
            log.warn("WeWorkRemotely RSS fetch failed: {}", e.getMessage());
        }
    }

    private void fetchCustomSite(PublicJobSite site, List<String> keywords, List<Job> out) {
        try {
            String body = http.get().uri(site.getFeedUrl())
                    .header("User-Agent", "ai-job-agent/0.1")
                    .retrieve().body(String.class);
            if (body == null || body.isBlank()) return;
            String sourceKey = site.getName().toLowerCase().replaceAll("[^a-z0-9]+", "-");

            if (site.getFeedType() == PublicJobSite.FeedType.RSS) {
                Document doc = Jsoup.parse(body, "", Parser.xmlParser());
                for (Element item : doc.select("item")) {
                    String title = item.selectFirst("title") != null ? item.selectFirst("title").text() : "";
                    String desc = item.selectFirst("description") != null ? item.selectFirst("description").text() : "";
                    String link = item.selectFirst("link") != null ? item.selectFirst("link").text() : "";
                    String guid = item.selectFirst("guid") != null ? item.selectFirst("guid").text() : link;
                    if (!matchesAnyKeyword(title + " " + desc, keywords)) continue;

                    Job j = new Job();
                    j.setSource(sourceKey);
                    j.setExternalId(String.valueOf((guid + title).hashCode()));
                    j.setTitle(title);
                    j.setCompany(site.getName());
                    j.setLocation("Remote");
                    j.setDescription(desc);
                    j.setUrl(link);
                    j.setPostedAt(Instant.now());
                    out.add(j);
                }
            } else {
                JsonNode root = mapper.readTree(body);
                JsonNode items = root.isArray() ? root : (root.has("jobs") ? root.path("jobs") : root.path("data"));
                if (!items.isArray()) return;
                for (JsonNode n : items) {
                    String title = n.path("title").asText(n.path("position").asText(""));
                    String desc = n.path("description").asText(n.path("jobDescription").asText(""));
                    if (title.isBlank() || !matchesAnyKeyword(title + " " + desc, keywords)) continue;
                    String extId = n.path("id").asText(n.path("slug").asText(String.valueOf(title.hashCode())));

                    Job j = new Job();
                    j.setSource(sourceKey);
                    j.setExternalId(extId);
                    j.setTitle(title);
                    j.setCompany(n.path("company").asText(n.path("company_name").asText(site.getName())));
                    j.setLocation(n.path("location").asText(n.path("candidate_required_location").asText("Remote")));
                    j.setDescription(desc);
                    j.setUrl(n.path("url").asText(""));
                    j.setPostedAt(Instant.now());
                    out.add(j);
                }
            }
        } catch (Exception e) {
            log.warn("Custom jobsite '{}' fetch failed: {}", site.getName(), e.getMessage());
        }
    }

    private boolean matchesAnyKeyword(String text, List<String> keywords) {
        String lower = text.toLowerCase();
        for (String kw : keywords) {
            for (String token : kw.toLowerCase().split("[,;\\s]+")) {
                if (token.length() > 2 && lower.contains(token)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean matchesLocation(String jobLocation, List<String> locations) {
        if (locations == null || locations.isEmpty()) return true;
        String loc = jobLocation == null ? "" : jobLocation.toLowerCase();
        if (loc.isBlank() || loc.contains("remote") || loc.contains("worldwide") || loc.contains("anywhere")) {
            return true;
        }
        for (String target : locations) {
            if (!target.isBlank() && loc.contains(target.trim().toLowerCase())) {
                return true;
            }
        }
        return false;
    }

    private String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
