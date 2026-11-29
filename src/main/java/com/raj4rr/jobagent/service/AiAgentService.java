package com.raj4rr.jobagent.service;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
@Service
public class AiAgentService {
 private final ObjectProvider<ChatClient.Builder> builders;
 public AiAgentService(ObjectProvider<ChatClient.Builder> builders){this.builders=builders;}
 public String generate(String provider,String prompt) {
  try {
   ChatClient.Builder b=builders.getIfAvailable();
   if(b==null) return "AI is not configured. Add OPENAI_API_KEY or start Ollama.";
   return b.build().prompt().system("You are a careful job-search assistant. Never invent candidate experience. Return concise, factual output.").user(prompt).call().content();
  } catch(Exception e) { return "AI unavailable ("+e.getClass().getSimpleName()+"). Review the job manually."; }
 }
}
