package com.raj4rr.jobagent.service;

import com.fasterxml.jackson.databind.*;
import com.raj4rr.jobagent.domain.Job;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.*;

@Component
public class JobSourceClient {
    private final RestClient http = RestClient.create();
    private final ObjectMapper mapper = new ObjectMapper();

    public List<Job> search(String keywords, String location) {
        List<Job> out = new ArrayList<>();
        fetchJobicy(keywords, location, out);
        fetchArbeitnow(keywords, location, out);
        return out;
    }

    private void fetchJobicy(String kw, String loc, List<Job> out) {
        try {
            JsonNode root = mapper.readTree(http.get().uri("https://jobicy.com/api/v2/remote-jobs?count=50&tag=" + enc(kw) + "&geo=" + enc(loc)).retrieve().body(String.class));
            for (JsonNode n : root.path("jobs")) {
                Job j = job("jobicy", n.path("id").asText(), n.path(" jobTitle").asText(n.path("jobTitle").asText()), n.path("companyName").asText(), n.path("jobGeo").asText(), n.path("jobDescription").asText(), n.path("url").asText());
                j.setEmploymentType(n.path("jobType").toString());
                out.add(j);
            }
        } catch (Exception ignored) {
        }
    }

    private void fetchArbeitnow(String kw, String loc, List<Job> out) {
        try {
            JsonNode root = mapper.readTree(http.get().uri("https://www.arbeitnow.com/api/job-board-api").retrieve().body(String.class));
            for (JsonNode n : root.path("data")) {
                String title = n.path("title").asText(), desc = n.path("description").asText(), place = n.path("location").asText();
                if ((title + " " + desc).toLowerCase().contains(kw.toLowerCase()) && (loc.isBlank() || place.toLowerCase().contains(loc.toLowerCase()))) {
                    Job j = job("arbeitnow", n.path("slug").asText(), title, n.path("company_name").asText(), place, desc, n.path("url").asText());
                    j.setEmploymentType(n.path("job_types").toString());
                    out.add(j);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private Job job(String source, String id, String title, String company, String location, String desc, String url) {
        Job j = new Job();
        j.setSource(source);
        j.setExternalId(id);
        j.setTitle(title);
        j.setCompany(company);
        j.setLocation(location);
        j.setDescription(desc);
        j.setUrl(url);
        j.setPostedAt(Instant.now());
        return j;
    }

    private String enc(String s) {
        return java.net.URLEncoder.encode(s, java.nio.charset.StandardCharsets.UTF_8);
    }
}
