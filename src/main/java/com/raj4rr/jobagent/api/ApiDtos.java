package com.raj4rr.jobagent.api;

import com.raj4rr.jobagent.domain.CandidateProfile;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

public class ApiDtos {
    public record SearchRequest(@NotEmpty List<String> keywords, @NotEmpty List<String> locations) {
    }

    public record ProfileRequest(@NotBlank String cvText, String keywords, String locations,
                                 String preferredEmployment) {
    }

    public record ProfileUpdateRequest(String keywords, String locations, String preferredEmployment, String cvText) {
    }

    public record StatusRequest(@NotBlank String status, String notes) {
    }

    public record RegisterRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 6, message = "Password must be at least 6 characters")
            String password,

            String fullName
    ) {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {
    }

    public record UserDto(Long id, String email, String fullName, String role, Instant createdAt) {
    }

    public record AuthResponse(String token, UserDto user, CandidateProfile profile) {
    }
}
