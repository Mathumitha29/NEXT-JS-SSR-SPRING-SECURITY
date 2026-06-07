package com.webtools.webtoolsapi.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Development-only endpoint.
 * Hit GET /api/debug/claims to inspect the JWT claims Spring Boot receives.
 * Remove this controller before deploying to production.
 */
@RestController
@RequestMapping("/api/debug")
public class DebugController {

    @GetMapping("/claims")
    public Map<String, Object> getClaims(@AuthenticationPrincipal Jwt jwt) {
        Map<String, Object> debug = new LinkedHashMap<>();
        debug.put("aud",      jwt.getAudience());
        debug.put("iss",      jwt.getIssuer());
        debug.put("sub",      jwt.getSubject());
        debug.put("roles",    jwt.getClaimAsStringList("roles"));
        debug.put("scp",      jwt.getClaimAsString("scp"));
        debug.put("name",     jwt.getClaimAsString("name"));
        debug.put("email",    jwt.getClaimAsString("preferred_username"));
        debug.put("appid",    jwt.getClaimAsString("appid"));
        debug.put("exp",      jwt.getExpiresAt());
        debug.put("issuedAt", jwt.getIssuedAt());
        debug.put("expired",  jwt.getExpiresAt() != null && jwt.getExpiresAt().isBefore(Instant.now()));
        return debug;
    }
}
