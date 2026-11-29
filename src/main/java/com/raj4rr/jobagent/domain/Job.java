package com.raj4rr.jobagent.domain;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(name="jobs", uniqueConstraints=@UniqueConstraint(columnNames={"source","external_id"}))
public class Job {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false) private String source;
 @Column(name="external_id",nullable=false) private String externalId;
 @Column(nullable=false, length=1000) private String title;
 private String company; private String location;
 @Column(length=500) private String employmentType;
 @Column(columnDefinition="TEXT") private String description;
 @Column(columnDefinition="TEXT") private String url;
 private String salary;
 private Instant postedAt;
 private Double matchScore;
 @Column(columnDefinition="TEXT") private String matchReason;
 private Instant createdAt=Instant.now();
 public Long getId(){return id;} public String getSource(){return source;} public void setSource(String v){source=v;}
 public String getExternalId(){return externalId;} public void setExternalId(String v){externalId=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;}
 public String getCompany(){return company;} public void setCompany(String v){company=v;}
 public String getLocation(){return location;} public void setLocation(String v){location=v;}
 public String getEmploymentType(){return employmentType;} public void setEmploymentType(String v){employmentType=v;}
 public String getDescription(){return description;} public void setDescription(String v){description=v;}
 public String getUrl(){return url;} public void setUrl(String v){url=v;}
 public String getSalary(){return salary;} public void setSalary(String v){salary=v;}
 public Instant getPostedAt(){return postedAt;} public void setPostedAt(Instant v){postedAt=v;}
 public Double getMatchScore(){return matchScore;} public void setMatchScore(Double v){matchScore=v;}
 public String getMatchReason(){return matchReason;} public void setMatchReason(String v){matchReason=v;}
 public Instant getCreatedAt(){return createdAt;}
}
