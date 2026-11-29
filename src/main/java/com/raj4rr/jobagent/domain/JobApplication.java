package com.raj4rr.jobagent.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "job_applications")
public class JobApplication {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Job job;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id")
    private UserAccount user;

    @Enumerated(EnumType.STRING)
    private Status status = Status.PENDING_APPROVAL;

    @Column(columnDefinition = "TEXT")
    private String coverLetter;

    @Column(columnDefinition = "TEXT")
    private String tailoredCvText;

    private Instant createdAt = Instant.now();
    private Instant submittedAt;
    private String notes;

    public enum Status { PENDING_APPROVAL, APPROVED, SUBMITTED, REJECTED, INTERVIEW, WITHDRAWN }

    public Long getId() { return id; }
    public Job getJob() { return job; }
    public void setJob(Job v) { job = v; }
    public UserAccount getUser() { return user; }
    public void setUser(UserAccount user) { this.user = user; }
    public Status getStatus() { return status; }
    public void setStatus(Status v) { status = v; }
    public String getCoverLetter() { return coverLetter; }
    public void setCoverLetter(String v) { coverLetter = v; }
    public String getTailoredCvText() { return tailoredCvText; }
    public void setTailoredCvText(String v) { tailoredCvText = v; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant v) { submittedAt = v; }
    public String getNotes() { return notes; }
    public void setNotes(String v) { notes = v; }
}
