package com.raj4rr.jobagent.service;

import com.raj4rr.jobagent.api.ApiDtos.*;
import com.raj4rr.jobagent.domain.CandidateProfile;
import com.raj4rr.jobagent.domain.UserAccount;
import com.raj4rr.jobagent.domain.UserSession;
import com.raj4rr.jobagent.repo.ProfileRepository;
import com.raj4rr.jobagent.repo.UserRepository;
import com.raj4rr.jobagent.repo.UserSessionRepository;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {
    private static final Duration SESSION_DURATION = Duration.ofDays(30);

    private final UserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final ProfileRepository profileRepository;

    public AuthService(UserRepository userRepository,
                       UserSessionRepository sessionRepository,
                       ProfileRepository profileRepository) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.profileRepository = profileRepository;
    }

    @PostConstruct
    public void initDefaultAdmin() {
        String adminEmail = "admin@jobagent.local";
        if (!userRepository.existsByEmailIgnoreCase(adminEmail)) {
            UserAccount admin = new UserAccount(adminEmail, PasswordUtil.hashPassword("admin123"), "Admin");
            admin.setRole(UserAccount.Role.ADMIN);
            admin = userRepository.save(admin);
            profileRepository.save(new CandidateProfile(admin));
        }
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String cleanEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new IllegalArgumentException("An account with this email already exists");
        }

        String passwordHash = PasswordUtil.hashPassword(request.password());
        String name = request.fullName() != null && !request.fullName().isBlank()
                ? request.fullName().trim()
                : cleanEmail.split("@")[0];

        UserAccount user = new UserAccount(cleanEmail, passwordHash, name);
        user.setLastLoginAt(Instant.now());
        user = userRepository.save(user);

        // Create default profile for the user
        CandidateProfile profile = new CandidateProfile(user);
        profile = profileRepository.save(profile);

        String token = createSession(user);
        return new AuthResponse(token, toUserDto(user), profile);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String cleanEmail = request.email().trim().toLowerCase();
        UserAccount user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (!PasswordUtil.verifyPassword(request.password(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        CandidateProfile profile = getOrCreateProfile(user);
        String token = createSession(user);
        return new AuthResponse(token, toUserDto(user), profile);
    }

    public Optional<UserAccount> resolveUser(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            return sessionRepository.findByTokenAndExpiresAtAfter(token, Instant.now())
                    .map(UserSession::getUser);
        }
        return Optional.empty();
    }

    @Transactional
    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            sessionRepository.deleteByToken(token);
        }
    }

    public CandidateProfile getOrCreateProfile(UserAccount user) {
        return profileRepository.findByUser(user)
                .orElseGet(() -> {
                    CandidateProfile newProfile = new CandidateProfile(user);
                    return profileRepository.save(newProfile);
                });
    }

    public CandidateProfile getEffectiveProfile(Optional<UserAccount> userOpt) {
        if (userOpt.isPresent()) {
            return getOrCreateProfile(userOpt.get());
        }
        // Fallback for unauthenticated access: return default or first profile
        return profileRepository.findById(1L)
                .orElseGet(() -> {
                    CandidateProfile fallback = new CandidateProfile();
                    fallback.setId(1L);
                    return profileRepository.save(fallback);
                });
    }

    public UserDto toUserDto(UserAccount user) {
        String role = user.getRole() != null ? user.getRole().name() : "USER";
        return new UserDto(user.getId(), user.getEmail(), user.getFullName(), role, user.getCreatedAt());
    }

    private String createSession(UserAccount user) {
        String token = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plus(SESSION_DURATION);
        UserSession session = new UserSession(token, user, expiresAt);
        sessionRepository.save(session);
        return token;
    }
}
