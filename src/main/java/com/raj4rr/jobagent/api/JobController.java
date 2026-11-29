package com.raj4rr.jobagent.api;
import com.raj4rr.jobagent.domain.*;
import com.raj4rr.jobagent.repo.*;
import com.raj4rr.jobagent.service.*;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.time.Instant;
import java.util.*;
@RestController @RequestMapping("/api")
@CrossOrigin(origins="http://localhost:5173")
public class JobController {
 private final JobRepository jobs; private final ProfileRepository profiles; private final ApplicationRepository apps;
 private final CvParser parser; private final JobOrchestrator orchestrator; private final AiAgentService ai;
 public JobController(JobRepository j,ProfileRepository p,ApplicationRepository a,CvParser cp,JobOrchestrator o,AiAgentService ai){jobs=j;profiles=p;apps=a;parser=cp;orchestrator=o;this.ai=ai;}
 @PostMapping("/profile") public CandidateProfile profile(@Valid @RequestBody ApiDtos.ProfileRequest r){
  CandidateProfile p=profiles.findById(1L).orElseGet(CandidateProfile::new); p.setCvText(r.cvText());p.setKeywords(r.keywords());p.setLocations(r.locations());p.setPreferredEmployment(r.preferredEmployment());return profiles.save(p);
 }
 @PostMapping(value="/profile/cv",consumes=MediaType.MULTIPART_FORM_DATA_VALUE) public Map<String,String> upload(@RequestParam("file") MultipartFile f)throws Exception{
  String text=parser.parse(f); CandidateProfile p=profiles.findById(1L).orElseGet(CandidateProfile::new);p.setCvText(text);profiles.save(p);return Map.of("message","CV parsed and stored","characters",String.valueOf(text.length()));
 }
 @GetMapping("/profile") public Optional<CandidateProfile> getProfile(){return profiles.findById(1L);}
 @PostMapping("/jobs/search") public List<Job> search(@Valid @RequestBody ApiDtos.SearchRequest r){return orchestrator.search(r.keywords(),r.locations());}
 @GetMapping("/jobs") public List<Job> allJobs(){return jobs.findTop200ByOrderByCreatedAtDesc();}
 @PostMapping("/jobs/{id}/prepare") public JobApplication prepare(@PathVariable Long id){
  Job j=jobs.findById(id).orElseThrow(); CandidateProfile p=profiles.findById(1L).orElseThrow(()->new IllegalStateException("Upload a CV first"));
  JobApplication a=new JobApplication();a.setJob(j);
  String prompt="Write a tailored cover letter. Use only the candidate facts supplied; do not invent experience. CV:\n"+p.getCvText()+"\nJOB:\n"+j.getTitle()+" at "+j.getCompany()+"\n"+j.getDescription();
  a.setCoverLetter(ai.generate("ollama",prompt)); a.setTailoredCvText(p.getCvText()); return apps.save(a);
 }
 @GetMapping("/applications") public List<JobApplication> applications(){return apps.findAllByOrderByCreatedAtDesc();}
 @PostMapping("/applications/{id}/approve") public JobApplication approve(@PathVariable Long id){
  JobApplication a=apps.findById(id).orElseThrow(); if(a.getStatus()!=JobApplication.Status.PENDING_APPROVAL) throw new IllegalStateException("Only pending applications can be approved");
  a.setStatus(JobApplication.Status.APPROVED); return apps.save(a);
 }
 @PostMapping("/applications/{id}/mark-submitted") public JobApplication submitted(@PathVariable Long id){
  JobApplication a=apps.findById(id).orElseThrow(); if(a.getStatus()!=JobApplication.Status.APPROVED) throw new IllegalStateException("Approve before marking submitted");
  a.setStatus(JobApplication.Status.SUBMITTED);a.setSubmittedAt(Instant.now());return apps.save(a);
 }
 @PatchMapping("/applications/{id}/status") public JobApplication status(@PathVariable Long id,@Valid @RequestBody ApiDtos.StatusRequest r){
  JobApplication a=apps.findById(id).orElseThrow();a.setStatus(JobApplication.Status.valueOf(r.status().toUpperCase()));a.setNotes(r.notes());return apps.save(a);
 }
}
