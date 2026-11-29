package com.raj4rr.jobagent.service;
import com.raj4rr.jobagent.domain.Job;
import java.util.List;
/** Implement one adapter per permitted source/API. */
public interface JobSourceProvider {
 String source();
 List<Job> search(String keyword,String location);
}
