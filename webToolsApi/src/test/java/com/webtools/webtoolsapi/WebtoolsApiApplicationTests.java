package com.webtools.webtoolsapi;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
@TestPropertySource(properties = {
        "spring.security.oauth2.resourceserver.jwt.jwk-set-uri=https://login.microsoftonline.com/test-tenant/discovery/v2.0/keys",
        "azure.ad.client-id=test-client-id",
        "azure.ad.tenant-id=test-tenant"
})
class WebtoolsApiApplicationTests {

    // Prevents JwtDecoderConfig from making a real network call to Azure during tests
    @MockitoBean
    JwtDecoder jwtDecoder;

    @Test
    void contextLoads() {
    }
}

