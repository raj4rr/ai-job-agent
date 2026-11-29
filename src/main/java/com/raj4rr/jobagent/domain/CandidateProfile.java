package com.raj4rr.jobagent.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "candidate_profile")
public class CandidateProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", unique = true)
    private UserAccount user;

    @Column(columnDefinition = "TEXT")
    private String cvText;

    @Column(length = 4000)
    private String keywords = "Java, Spring Boot, React, AI";

    @Column(length = 2000)
    private String locations = "Remote, Germany, Switzerland, Netherlands";

    private String preferredEmployment = "Full-time,Contract";
    private Instant updatedAt = Instant.now();

    public CandidateProfile() {}

    public CandidateProfile(UserAccount user) {
        this.user = user;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public UserAccount getUser() { return user; }
    public void setUser(UserAccount user) { this.user = user; }
    public String getCvText() { return cvText; }
    public void setCvText(String v) { this.cvText = v; this.updatedAt = Instant.now(); }
    public String getKeywords() { return keywords; }
    public void setKeywords(String v) { this.keywords = v; this.updatedAt = Instant.now(); }
    public String getLocations() { return locations; }
    public void setLocations(String v) { this.locations = v; this.updatedAt = Instant.now(); }
    public String getPreferredEmployment() { return preferredEmployment; }
    public void setPreferredEmployment(String v) { this.preferredEmployment = v; this.updatedAt = Instant.now(); }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
