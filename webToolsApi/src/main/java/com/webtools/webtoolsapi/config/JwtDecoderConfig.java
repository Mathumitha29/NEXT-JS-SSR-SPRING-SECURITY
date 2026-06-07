package com.webtools.webtoolsapi.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.*;

@Configuration
public class JwtDecoderConfig {

    @Value("${azure.ad.client-id}")
    private String clientId;

    @Value("${azure.ad.tenant-id}")
    private String tenantId;

    @Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri}")
    private String jwkSetUri;

    /**
     * Custom JwtDecoder with explicit issuer + audience validation.
     *
     * Issuer: Azure access tokens carry one of two issuers depending on the app
     * manifest's accessTokenAcceptedVersion:
     *   v1 (default null): https://sts.windows.net/{tenantId}/
     *   v2:                https://login.microsoftonline.com/{tenantId}/v2.0
     * We accept both to avoid a hard dependency on the Azure Portal manifest value.
     *
     * Audience: jwt.getAudience() is always List<String> regardless of whether the
     * raw JWT carries a JSON string or array — safe for single-audience tokens.
     */
    @Bean
    public JwtDecoder jwtDecoder() {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();

        // Accept both v1 (sts.windows.net) and v2 (login.microsoftonline.com) issuers
        // as long as they belong to the configured tenant.
        OAuth2TokenValidator<Jwt> issuerValidator = jwt -> {
            String iss = jwt.getIssuer() != null ? jwt.getIssuer().toString() : "";
            boolean valid = iss.equals("https://login.microsoftonline.com/" + tenantId + "/v2.0")
                         || iss.equals("https://sts.windows.net/" + tenantId + "/");
            return valid
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error(
                            "invalid_token",
                            "Token issuer '" + iss + "' does not belong to tenant " + tenantId,
                            null));
        };

        // Audience: accept api://{clientId} (v2 scope) or bare clientId (v1 tokens)
        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> {
            var audiences = jwt.getAudience();
            boolean valid = audiences.contains(clientId) || audiences.contains("api://" + clientId);
            return valid
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error(
                            "invalid_token",
                            "Token audience does not include api://" + clientId,
                            null));
        };

        // JwtValidators.createDefault() applies exp + nbf timestamp checks
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(), issuerValidator, audienceValidator));
        return decoder;
    }
}

