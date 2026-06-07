package com.webtools.webtoolsapi.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://login.microsoftonline.com/test-tenant/discovery/v2.0/keys",
        "azure.ad.client-id=test-client-id",
        "azure.ad.tenant-id=test-tenant"
})
class ApiControllerTest {

    // Prevents JwtDecoderConfig from making a real network call to Azure during tests.
    // Tests use .with(jwt(...)) which bypasses the JwtDecoder entirely.
    @MockitoBean
    JwtDecoder jwtDecoder;

    @Autowired
    private MockMvc mockMvc;

    // ── /api/menu ────────────────────────────────────────────────

    @Test
    void menu_withAdminRole_returns200() throws Exception {
        mockMvc.perform(get("/api/menu")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].label").value("Dashboard"));
    }

    @Test
    void menu_withViewerRole_returns200() throws Exception {
        mockMvc.perform(get("/api/menu")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_VIEWER"))))
                .andExpect(status().isOk());
    }

    @Test
    void menu_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/menu"))
                .andExpect(status().isUnauthorized());
    }

    // ── /api/userInfo ─────────────────────────────────────────────

    @Test
    void userInfo_withValidJwt_returnsUserDetails() throws Exception {
        mockMvc.perform(get("/api/userInfo")
                        .with(jwt()
                                .authorities(new SimpleGrantedAuthority("ROLE_VIEWER"))
                                .jwt(builder -> builder
                                        .claim("name", "Jane Doe")
                                        .claim("preferred_username", "jane@example.com")
                                        .claim("oid", "abc-123")
                                        .claim("roles", java.util.List.of("Viewer")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Jane Doe"))
                .andExpect(jsonPath("$.email").value("jane@example.com"))
                .andExpect(jsonPath("$.objectId").value("abc-123"));
    }

    // ── /api/viewDetails ──────────────────────────────────────────

    @Test
    void viewDetails_withViewerRole_returns200() throws Exception {
        mockMvc.perform(get("/api/viewDetails")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_VIEWER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.section").value("View"));
    }

    @Test
    void viewDetails_withAdminRole_returns403() throws Exception {
        mockMvc.perform(get("/api/viewDetails")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isForbidden());
    }

    // ── /api/adminDetails ─────────────────────────────────────────

    @Test
    void adminDetails_withAdminRole_returns200() throws Exception {
        mockMvc.perform(get("/api/adminDetails")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.section").value("Admin"));
    }

    @Test
    void adminDetails_withViewerRole_returns403() throws Exception {
        mockMvc.perform(get("/api/adminDetails")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_VIEWER"))))
                .andExpect(status().isForbidden());
    }

    // ── /actuator/health ──────────────────────────────────────────

    @Test
    void actuatorHealth_noToken_returns200() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());
    }
}
