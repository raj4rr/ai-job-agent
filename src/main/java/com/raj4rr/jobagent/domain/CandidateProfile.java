package com.raj4rr.jobagent.domain;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="candidate_profile")
public class CandidateProfile {
 @Id private Long id=1L;
 @Column(length=30000) private String cvText;
 @Column(length=4000) private String keywords;
 @Column(length=2000) private String locations;
 private String preferredEmployment="Full-time,Contract";
 private Instant updatedAt=Instant.now();
 public Long getId(){return id;} public String getCvText(){return cvText;} public void setCvText(String v){cvText=v;updatedAt=Instant.now();}
 public String getKeywords(){return keywords;} public void setKeywords(String v){keywords=v;}
 public String getLocations(){return locations;} public void setLocations(String v){locations=v;}
 public String getPreferredEmployment(){return preferredEmployment;} public void setPreferredEmployment(String v){preferredEmployment=v;}
}
