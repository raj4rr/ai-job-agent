package com.raj4rr.jobagent.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "public_job_sites")
public class PublicJobSite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String feedUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FeedType feedType = FeedType.RSS;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApprovalStatus approvalStatus = ApprovalStatus.PENDING_APPROVAL;

    private boolean enabled = false;
    private Long createdByUserId;
    private Instant createdAt = Instant.now();

    public enum FeedType { JSON, RSS }
    public enum ApprovalStatus { PENDING_APPROVAL, APPROVED, REJECTED }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getFeedUrl() { return feedUrl; }
    public void setFeedUrl(String feedUrl) { this.feedUrl = feedUrl; }
    public FeedType getFeedType() { return feedType; }
    public void setFeedType(FeedType feedType) { this.feedType = feedType; }
    public ApprovalStatus getApprovalStatus() { return approvalStatus; }
    public void setApprovalStatus(ApprovalStatus approvalStatus) { this.approvalStatus = approvalStatus; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public Long getCreatedByUserId() { return createdByUserId; }
    public void setCreatedByUserId(Long createdByUserId) { this.createdByUserId = createdByUserId; }
    public Instant getCreatedAt() { return createdAt; }
}
