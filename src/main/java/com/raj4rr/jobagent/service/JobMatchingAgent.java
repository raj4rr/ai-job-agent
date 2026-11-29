package com.raj4rr.jobagent.service;
import com.raj4rr.jobagent.domain.*;
import org.springframework.stereotype.Service;
import java.util.*;
@Service
public class JobMatchingAgent {
 private final AiAgentService ai;
 public JobMatchingAgent(AiAgentService ai){this.ai=ai;}
 public void score(Job job,CandidateProfile profile) {
  String cv=profile==null||profile.getCvText()==null?"":profile.getCvText();
  String terms=(profile==null||profile.getKeywords()==null?"Java Spring Boot AI":profile.getKeywords()).toLowerCase();
  String desc=job.getDescription()==null?"":job.getDescription();
  String text=(job.getTitle()+" "+desc).toLowerCase();
  long hits=Arrays.stream(terms.split("[,; ]+")).filter(t->t.length()>2&&text.contains(t)).distinct().count();
  double score=Math.min(95,Math.max(10,hits*12.0));
  job.setMatchScore(score);
  job.setMatchReason("Keyword overlap: "+hits+" matching terms. AI review is advisory; verify requirements against the original posting.");
  if(!cv.isBlank() && score>=36) {
   String review=ai.generate("ollama","Assess job fit using only evidence in this CV. Return 2 concise sentences. CV: "+cv.substring(0,Math.min(cv.length(),5000))+" JOB: "+job.getTitle()+" "+desc.substring(0,Math.min(desc.length(),2500)));
   job.setMatchReason(review);
  }
 }
}
