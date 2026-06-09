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
        debug.put("userName", jwt.getClaimAsString("userName"));
        debug.put("email",    jwt.getClaimAsString("email"));
        debug.put("group",    jwt.getClaimAsString("group"));
        debug.put("iss",      jwt.getIssuer());
        debug.put("jti",      jwt.getId());
        debug.put("iat",      jwt.getIssuedAt());
        debug.put("exp",      jwt.getExpiresAt());
        debug.put("expired",  jwt.getExpiresAt() != null && jwt.getExpiresAt().isBefore(Instant.now()));
        return debug;
    }
}
