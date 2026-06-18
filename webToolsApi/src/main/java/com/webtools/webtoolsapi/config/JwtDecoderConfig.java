package com.webtools.webtoolsapi.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.*;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Configuration
public class JwtDecoderConfig {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.issuer}")
    private String expectedIssuer;

    /**
     * Custom JwtDecoder for HMAC-signed (HS256) tokens issued by the Next.js frontend.
     * Validates signature, expiry, and issuer ("webtools-nextjs").
     */
    @Bean
    public JwtDecoder jwtDecoder() {
        SecretKey key = new SecretKeySpec(
                secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");

        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key).build();

        // Spring Security converts `iss` to URL by default — override to keep it as a plain String
        // so non-URL issuers like "webtools-nextjs" are preserved correctly.
        decoder.setClaimSetConverter(MappedJwtClaimSetConverter.withDefaults(
                Map.of(JwtClaimNames.ISS, obj -> obj != null ? obj.toString() : null)
        ));

        OAuth2TokenValidatorResult success = OAuth2TokenValidatorResult.success();

        // Validate issuer matches configured value
        OAuth2TokenValidator<Jwt> issuerValidator = jwt -> {
            Object issClaim = jwt.getClaim(JwtClaimNames.ISS);
            String iss = issClaim != null ? issClaim.toString() : "";
            return iss.equals(expectedIssuer)
                    ? success
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error(
                            "invalid_token",
                            "Token issuer '" + iss + "' does not match expected '" + expectedIssuer + "'",
                            null));
        };

        // JwtValidators.createDefault() applies exp + nbf timestamp checks
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(), issuerValidator));
        return decoder;
    }
}

