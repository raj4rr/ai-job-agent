package com.raj4rr.jobagent.api;

import com.raj4rr.jobagent.domain.CompanySite;
import com.raj4rr.jobagent.domain.UserAccount;
import com.raj4rr.jobagent.repo.CompanySiteRepository;
import com.raj4rr.jobagent.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/company-sites")
@CrossOrigin(origins = "http://localhost:5173")
public class CompanySiteController {
    private final CompanySiteRepository sites;
    private final AuthService authService;

    public CompanySiteController(CompanySiteRepository sites, AuthService authService) {
        this.sites = sites;
        this.authService = authService;
    }

    public record CompanySiteRequest(@NotBlank String companyName, @NotBlank String careersUrl, String notes) {
    }

    @GetMapping
    public List<CompanySite> list() {
        return sites.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping
    public CompanySite create(@Valid @RequestBody CompanySiteRequest req, HttpServletRequest request) {
        UserAccount user = authService.resolveUser(request)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
        CompanySite site = new CompanySite();
        site.setCompanyName(req.companyName().trim());
        site.setCareersUrl(req.careersUrl().trim());
        site.setNotes(req.notes() != null ? req.notes().trim() : "");
        site.setEnabled(true);
        site.setCreatedByUserId(user.getId());
        return sites.save(site);
    }

    @PutMapping("/{id}")
    public CompanySite update(@PathVariable Long id, @Valid @RequestBody CompanySiteRequest req, HttpServletRequest request) {
        CompanySite site = sites.findById(id).orElseThrow();
        requireOwnerOrAdmin(site.getCreatedByUserId(), request);
        site.setCompanyName(req.companyName().trim());
        site.setCareersUrl(req.careersUrl().trim());
        site.setNotes(req.notes() != null ? req.notes().trim() : "");
        return sites.save(site);
    }

    @PatchMapping("/{id}/toggle")
    public CompanySite toggle(@PathVariable Long id, HttpServletRequest request) {
        CompanySite site = sites.findById(id).orElseThrow();
        requireOwnerOrAdmin(site.getCreatedByUserId(), request);
        site.setEnabled(!site.isEnabled());
        return sites.save(site);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, HttpServletRequest request) {
        CompanySite site = sites.findById(id).orElseThrow();
        requireOwnerOrAdmin(site.getCreatedByUserId(), request);
        sites.deleteById(id);
    }

    private void requireOwnerOrAdmin(Long ownerId, HttpServletRequest request) {
        UserAccount user = authService.resolveUser(request)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
        boolean isAdmin = user.getRole() == UserAccount.Role.ADMIN;
        boolean isOwner = ownerId != null && ownerId.equals(user.getId());
        if (!isAdmin && !isOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the owner or an admin can modify this site");
        }
    }
}
