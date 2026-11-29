package com.raj4rr.jobagent.api;
import jakarta.validation.constraints.*;
public class ApiDtos {
 public record SearchRequest(@NotEmpty java.util.List<String> keywords, @NotEmpty java.util.List<String> locations) {}
 public record ProfileRequest(@NotBlank String cvText, String keywords, String locations, String preferredEmployment) {}
 public record StatusRequest(@NotBlank String status, String notes) {}
}
