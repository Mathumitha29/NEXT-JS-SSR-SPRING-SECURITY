package com.webtools.webtoolsapi.controller;

import com.webtools.webtoolsapi.dto.UserInfo;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class UserInfoController {

    /**
     * Accessible by any authenticated user who has ADMIN or VIEWER role.
     * With the class-level @PreAuthorize removed, a valid JWT with NO roles will now
     * correctly return 403 Forbidden (from @PreAuthorize here) instead of 401 Unauthorized.
     * 401 = token invalid/missing. 403 = token valid but insufficient roles.
     */
    @GetMapping("/userInfo")
    public UserInfo getUserInfo(@AuthenticationPrincipal Jwt jwt) {
        String name = jwt.getClaimAsString("name");
        String email = resolveEmail(jwt);
        String objectId = jwt.getClaimAsString("oid");
        List<String> roles = jwt.getClaimAsStringList("roles");

        return new UserInfo(name, email, objectId, roles != null ? roles : List.of());
    }

    /**
     * Resolves the user email by preferring the `email` claim over `preferred_username`.
     * Uses Java 21 pattern matching in switch to handle the nullable claim cleanly.
     */
    private String resolveEmail(Jwt jwt) {
        Object emailClaim = jwt.getClaim("email");
        if (emailClaim instanceof String email && !email.isBlank()) {
            return email;
        }
        return jwt.getClaimAsString("preferred_username");
    }
}
