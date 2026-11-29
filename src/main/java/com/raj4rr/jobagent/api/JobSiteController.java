package com.raj4rr.jobagent.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.raj4rr.jobagent.domain.PublicJobSite;
import com.raj4rr.jobagent.domain.UserAccount;
import com.raj4rr.jobagent.repo.PublicJobSiteRepository;
import com.raj4rr.jobagent.service.AuthService;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.parser.Parser;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/jobsites")
@CrossOrigin(origins = "http://localhost:5173")
public class JobSiteController {
    private final PublicJobSiteRepository sites;
    private final AuthService authService;

    public JobSiteController(PublicJobSiteRepository sites, AuthService authService) {
        this.sites = sites;
        this.authService = authService;
    }

    public record JobSiteRequest(@NotBlank String name, @NotBlank String feedUrl, PublicJobSite.FeedType feedType) {}

    @PostConstruct
    public void initDefaults() {
        seedDefaults();
    }

    @PostMapping("/seed-defaults")
    public List<PublicJobSite> seedDefaults() {
        List<JobSiteRequest> defaults = new java.util.ArrayList<>();

        // Global & Regional General Feeds
        defaults.add(new JobSiteRequest("Remotive (All Remote)", "https://remotive.com/api/remote-jobs?limit=30", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("Arbeitnow (Germany & Europe)", "https://www.arbeitnow.com/api/job-board-api", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("WeWorkRemotely (All Remote)", "https://weworkremotely.com/remote-jobs.rss", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("Himalayas (Global Remote)", "https://himalayas.app/jobs/api?limit=30", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("Working Nomads (Global)", "https://www.workingnomads.com/api/exposed_jobs/", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("RemoteOK (All Remote)", "https://remoteok.com/api", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("Jobicy (Global Remote)", "https://jobicy.com/api/v2/remote-jobs?count=30", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("USAJOBS (US Federal)", "https://data.usajobs.gov/api/search?ResultsPerPage=25", PublicJobSite.FeedType.JSON));
        defaults.add(new JobSiteRequest("Authentic Jobs (Tech & Design)", "https://authenticjobs.com/feed/", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("LaraJobs (PHP / Laravel)", "https://larajobs.com/feed", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("Python.org Jobs", "https://www.python.org/jobs/feed/rss/", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("DjangoJobs", "https://djangojobs.net/jobs/rss/", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("CryptoJobsList", "https://cryptojobslist.com/rss", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("Remote.co (Tech)", "https://remote.co/remote-jobs/developer/feed/", PublicJobSite.FeedType.RSS));
        defaults.add(new JobSiteRequest("PowerToFly (Global)", "https://powertofly.com/jobs/rss", PublicJobSite.FeedType.RSS));

        // Jobicy Country Feeds (35 countries worldwide)
        String[] countries = {
                "usa", "uk", "germany", "switzerland", "france", "canada", "netherlands",
                "spain", "italy", "sweden", "norway", "denmark", "finland", "poland",
                "portugal", "ireland", "austria", "belgium", "australia", "new-zealand",
                "singapore", "japan", "india", "brazil", "mexico", "argentina",
                "uae", "israel", "south-africa", "south-korea", "czechia", "romania",
                "hungary", "greece", "turkey"
        };
        for (String c : countries) {
            String label = Character.toUpperCase(c.charAt(0)) + c.substring(1).replace('-', ' ');
            defaults.add(new JobSiteRequest("Jobicy (" + label + ")", "https://jobicy.com/api/v2/remote-jobs?count=30&geo=" + c, PublicJobSite.FeedType.JSON));
        }

        // Remotive Category Feeds (12 categories)
        String[] remotiveCats = {
                "software-dev", "data", "devops", "product", "design", "marketing",
                "sales", "customer-support", "finance-legal", "hr", "qa", "writing"
        };
        for (String cat : remotiveCats) {
            defaults.add(new JobSiteRequest("Remotive (" + cat + ")", "https://remotive.com/api/remote-jobs?limit=30&category=" + cat, PublicJobSite.FeedType.JSON));
        }

        // WeWorkRemotely Category RSS Feeds (7 categories)
        String[] wwrCats = {
                "remote-programming-jobs", "remote-design-jobs", "remote-devops-sysadmin-jobs",
                "remote-product-jobs", "remote-customer-support-jobs",
                "remote-sales-and-marketing-jobs", "remote-management-and-finance-jobs"
        };
        for (String cat : wwrCats) {
            defaults.add(new JobSiteRequest("WeWorkRemotely (" + cat.replace("remote-", "").replace("-jobs", "") + ")",
                    "https://weworkremotely.com/categories/" + cat + ".rss", PublicJobSite.FeedType.RSS));
        }

        // RemoteOK Tech Tag Feeds (15 tags)
        String[] remoteOkTags = {
                "java", "spring", "react", "python", "golang", "devops", "ai",
                "machine-learning", "full-stack", "backend", "frontend", "cloud",
                "kubernetes", "typescript", "nodejs"
        };
        for (String tag : remoteOkTags) {
            defaults.add(new JobSiteRequest("RemoteOK (" + tag + ")", "https://remoteok.com/api?tag=" + tag, PublicJobSite.FeedType.JSON));
        }

        // Jobicy Industry / Role Feeds (16 categories)
        String[] jobicyTags = {
                "java", "python", "react", "devops", "ai", "data-science", "cloud",
                "security", "product", "design", "qa", "mobile", "fullstack", "backend", "frontend", "engineering"
        };
        for (String tag : jobicyTags) {
            defaults.add(new JobSiteRequest("Jobicy (" + tag + ")", "https://jobicy.com/api/v2/remote-jobs?count=30&tag=" + tag, PublicJobSite.FeedType.JSON));
        }

        for (JobSiteRequest req : defaults) {
            boolean exists = sites.findAll().stream().anyMatch(s -> s.getFeedUrl().equalsIgnoreCase(req.feedUrl()));
            if (!exists) {
                PublicJobSite site = new PublicJobSite();
                site.setName(req.name());
                site.setFeedUrl(req.feedUrl());
                site.setFeedType(req.feedType());
                site.setApprovalStatus(PublicJobSite.ApprovalStatus.APPROVED);
                site.setEnabled(true);
                sites.save(site);
            }
        }
        return sites.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping
    public List<PublicJobSite> list(HttpServletRequest request) {
        return authService.resolveUser(request)
                .map(user -> user.getRole() == UserAccount.Role.ADMIN
                        ? sites.findAllByOrderByCreatedAtDesc()
                        : sites.findAllByCreatedByUserIdOrderByCreatedAtDesc(user.getId()))
                .orElse(List.of());
    }

    @PostMapping
    public PublicJobSite create(@Valid @RequestBody JobSiteRequest req, HttpServletRequest request) {
        UserAccount user = authService.resolveUser(request)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
        PublicJobSite site = new PublicJobSite();
        site.setName(req.name().trim());
        site.setFeedUrl(req.feedUrl().trim());
        site.setFeedType(req.feedType() != null ? req.feedType() : PublicJobSite.FeedType.RSS);
        site.setApprovalStatus(user.getRole() == UserAccount.Role.ADMIN
                ? PublicJobSite.ApprovalStatus.APPROVED
                : PublicJobSite.ApprovalStatus.PENDING_APPROVAL);
        site.setEnabled(user.getRole() == UserAccount.Role.ADMIN);
        site.setCreatedByUserId(user.getId());
        return sites.save(site);
    }

    @PutMapping("/{id}")
    public PublicJobSite update(@PathVariable Long id, @Valid @RequestBody JobSiteRequest req, HttpServletRequest request) {
        PublicJobSite site = sites.findById(id).orElseThrow();
        requireOwnerOrAdmin(site.getCreatedByUserId(), request);
        site.setName(req.name().trim());
        site.setFeedUrl(req.feedUrl().trim());
        if (req.feedType() != null) site.setFeedType(req.feedType());
        return sites.save(site);
    }

    @PatchMapping("/{id}/approve")
    public PublicJobSite approve(@PathVariable Long id, HttpServletRequest request) {
        UserAccount user = authService.resolveUser(request)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
        if (user.getRole() != UserAccount.Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin role required");
        }
        PublicJobSite site = sites.findById(id).orElseThrow();
        site.setApprovalStatus(PublicJobSite.ApprovalStatus.APPROVED);
        site.setEnabled(true);
        return sites.save(site);
    }

    @GetMapping("/inspect")
    public Map<String, Object> inspect(@RequestParam String url) {
        try {
            String body = RestClient.create().get().uri(url.trim())
                    .header("User-Agent", "ai-job-agent/0.1")
                    .retrieve().body(String.class);
            if (body == null || body.isBlank()) {
                return Map.of("valid", false, "message", "Empty response from URL");
            }
            String trimmed = body.trim();
            if (trimmed.startsWith("<")) {
                Document doc = Jsoup.parse(trimmed, "", Parser.xmlParser());
                int items = doc.select("item").size();
                Element titleEl = doc.selectFirst("channel > title");
                String title = titleEl != null ? titleEl.text().trim() : "";
                if (title.isBlank()) {
                    title = URI.create(url.trim()).getHost();
                }
                boolean isRss = items > 0 || doc.selectFirst("rss, feed") != null;
                if (isRss) {
                    return Map.of(
                            "valid", true,
                            "feedType", "RSS",
                            "name", title,
                            "itemCount", items,
                            "message", "RSS feed detected (" + items + " items)"
                    );
                }
            } else if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
                ObjectMapper mapper = new ObjectMapper();
                JsonNode root = mapper.readTree(trimmed);
                JsonNode items = root.isArray() ? root : (root.has("jobs") ? root.path("jobs") : root.path("data"));
                int count = items.isArray() ? items.size() : 0;
                String host = URI.create(url.trim()).getHost();
                return Map.of(
                        "valid", true,
                        "feedType", "JSON",
                        "name", host != null ? host : "JSON Feed",
                        "itemCount", count,
                        "message", "JSON API detected (" + count + " items)"
                );
            }
            return Map.of("valid", false, "message", "URL does not appear to be a valid RSS or JSON feed");
        } catch (Exception e) {
            return Map.of("valid", false, "message", "Could not inspect URL: " + e.getMessage());
        }
    }

    @PatchMapping("/{id}/toggle")
    public PublicJobSite toggle(@PathVariable Long id, HttpServletRequest request) {
        PublicJobSite site = sites.findById(id).orElseThrow();
        requireOwnerOrAdmin(site.getCreatedByUserId(), request);
        site.setEnabled(!site.isEnabled());
        return sites.save(site);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, HttpServletRequest request) {
        PublicJobSite site = sites.findById(id).orElseThrow();
        requireOwnerOrAdmin(site.getCreatedByUserId(), request);
        sites.deleteById(id);
    }

    private void requireOwnerOrAdmin(Long ownerId, HttpServletRequest request) {
        UserAccount user = authService.resolveUser(request)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
        boolean isAdmin = user.getRole() == UserAccount.Role.ADMIN;
        boolean isOwner = ownerId != null && ownerId.equals(user.getId());
        if (!isAdmin && !isOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the owner or an admin can modify this site");
        }
    }
}
