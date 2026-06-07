# webtools-api

Spring Boot 4 / Java 21 OAuth2 Resource Server secured with Microsoft Entra ID (Azure AD) JWTs.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Language | Java 21 |
| Framework | Spring Boot 4.0.6 |
| Security | Spring Security 7 + OAuth2 Resource Server |
| Identity | Microsoft Entra ID (Azure AD) |
| Build | Maven |

---

## Project Structure

```
src/main/java/com/webtools/webtoolsapi/
├── WebtoolsApiApplication.java
├── config/
│   ├── JwtDecoderConfig.java       # Custom JWT decoder (dual-issuer + aud validation)
│   ├── SecurityConfig.java         # CSRF, CORS, role-based URL matchers
│   └── DebugController.java        # /api/debug/claims (dev only)
├── controller/
│   ├── MenuController.java         # GET /api/menu
│   ├── UserInfoController.java     # GET /api/userInfo
│   └── DetailsController.java      # GET /api/viewDetails, /api/adminDetails
└── dto/
    ├── MenuItem.java               # Java 21 record
    ├── UserInfo.java               # Java 21 record
    └── SectionDetails.java         # Java 21 record
```

---

## API Endpoints

| Method | Path | Roles Allowed |
|---|---|---|
| GET | `/api/menu` | ADMIN, VIEWER |
| GET | `/api/userInfo` | ADMIN, VIEWER |
| GET | `/api/viewDetails` | VIEWER only |
| GET | `/api/adminDetails` | ADMIN only |
| GET | `/api/debug/claims` | Any authenticated user |
| GET | `/actuator/health` | Public |

---

## Configuration

All secrets are passed as environment variables. No credentials are hardcoded.

```properties
# application.properties
azure.ad.tenant-id=${AZURE_AD_TENANT_ID:your-tenant-id}
azure.ad.client-id=${AZURE_AD_CLIENT_ID:your-client-id}
spring.security.oauth2.resourceserver.jwt.jwk-set-uri=\
  https://login.microsoftonline.com/${AZURE_AD_TENANT_ID:your-tenant-id}/discovery/v2.0/keys
```

| Env Var | Description |
|---|---|
| `AZURE_AD_TENANT_ID` | Azure Directory (tenant) ID |
| `AZURE_AD_CLIENT_ID` | App Registration client ID of this API |

---

## Running Locally

```bash
export AZURE_AD_TENANT_ID=your-tenant-id
export AZURE_AD_CLIENT_ID=your-client-id

./mvnw spring-boot:run
```

Then test:

```bash
# Get a token from Azure, then:
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/debug/claims
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/userInfo
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/menu
```

---

## Running Tests

```bash
./mvnw test
```

Tests use `@MockitoBean JwtDecoder` to bypass real Azure calls. Mock JWTs are injected via `.with(jwt().authorities(...))`.

---

## Azure AD Setup Checklist

Before tokens will work end-to-end:

```
□ App Registration created for this API in Azure Portal
□ "Expose an API" → add scope: access_as_user
□ App Roles defined: Admin, Viewer (value field must match exactly)
□ App Roles assigned to users: Azure Portal → Enterprise Apps → Users and groups
□ Next.js requests scope: api://{clientId}/.default  (NOT User.Read / Graph scopes)
□ accessTokenAcceptedVersion in manifest: set to 2 for v2.0 tokens (optional)
```

---

## Lessons Learned & Pitfalls

These are real issues encountered during development of this service. Reference when building future Spring Boot API services.

---

### 🔴 Mistakes to Avoid

#### 1. Wrong `aud` claim type assumption
- **What happened**: Used `JwtClaimValidator<List<String>>` for audience validation. Azure v2.0 sends `aud` as a JSON **string** (not an array) for single-audience tokens. Nimbus parses it as `String`, the cast to `List<String>` failed silently → every token rejected with 401.
- **Fix**: Always use `jwt.getAudience()` — Spring's `Jwt` class always normalises it to `List<String>` regardless of the wire format.

```java
// ❌ Wrong — ClassCastException on Azure tokens
new JwtClaimValidator<List<String>>(JwtClaimNames.AUD, aud -> aud.contains(clientId))

// ✅ Correct — Spring normalises aud to List<String>
jwt -> {
    var audiences = jwt.getAudience();
    return audiences.contains(clientId) || audiences.contains("api://" + clientId);
}
```

---

#### 2. Issuer version mismatch (v1 vs v2)
- **What happened**: Configured `issuer-uri` for v2.0 (`https://login.microsoftonline.com/{tenant}/v2.0`) but the real tokens had a v1.0 issuer (`https://sts.windows.net/{tenant}/`) because `accessTokenAcceptedVersion` defaults to `null` in the Azure app manifest.
- **Fix**: Validate **both** issuer formats. Never assume v2.0 until explicitly set in Azure Portal.

```java
// ✅ Accept both v1 and v2 issuers
String issuerV1 = "https://sts.windows.net/" + tenantId + "/";
String issuerV2 = "https://login.microsoftonline.com/" + tenantId + "/v2.0";
boolean valid = iss.equals(issuerV1) || iss.equals(issuerV2);
```

---

#### 3. Using `JwtDecoders.fromIssuerLocation()` naively
- **What happened**: `fromIssuerLocation()` makes a live network call to the OIDC discovery endpoint at startup. This broke all tests and only handled one issuer format.
- **Fix**: Use `NimbusJwtDecoder.withJwkSetUri()` and build validators manually for full control and testability.

```java
// ✅ No startup network call, full control over validators
NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
    JwtValidators.createDefault(), issuerValidator, audienceValidator));
```

---

#### 4. Hardcoded secrets in `application.properties`
- **What happened**: Tenant ID and client ID were committed as literal values.
- **Fix**: Use `${ENV_VAR:local-default}` — env vars in production, defaults for local dev.

```properties
# ✅ Safe pattern
azure.ad.tenant-id=${AZURE_AD_TENANT_ID:local-default-tenant-id}
azure.ad.client-id=${AZURE_AD_CLIENT_ID:local-default-client-id}
```

---

#### 5. `@PreAuthorize` at class level masking 401 vs 403
- **What happened**: Class-level `@PreAuthorize("hasAnyRole('ADMIN','VIEWER')")` caused 401 (unauthenticated) instead of 403 (forbidden) when roles were missing, making it harder to diagnose.
- **Fix**: Put `@PreAuthorize` at method level. 401 = not authenticated, 403 = authenticated but wrong role — these must be distinct.

---

#### 6. Testing with the wrong token (Microsoft Graph token)
- **What happened**: Tested with a token scoped to Microsoft Graph (`aud: 00000003-...`). Spring Security correctly rejected it — wasted debugging time looking at Spring config.
- **Fix**: Decode every token at [jwt.ms](https://jwt.ms) first. Check `aud` and `iss` match your config **before** touching Spring code.

---

#### 7. No debug endpoint during development
- **What happened**: Had no way to verify what claims Spring actually received from the token, making issuer/audience mismatches hard to diagnose.
- **Fix**: Add a `/api/debug/claims` endpoint from day one in dev. No `@PreAuthorize`, just `.authenticated()`. Remove or restrict it before going to production.

---

#### 8. Spring Boot 4 breaking changes (`@MockBean` → `@MockitoBean`)
- **What happened**: Spring Boot 4 / Spring 7 renamed `@MockBean` to `@MockitoBean` with a new import path — caused test compilation failures.
- **Fix**: Always check the [Spring Boot Migration Guide](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide) when upgrading major versions.

```java
// ❌ Spring Boot 3
import org.springframework.boot.test.mock.mockito.MockBean;

// ✅ Spring Boot 4
import org.springframework.test.context.bean.override.mockito.MockitoBean;
```

---

### ✅ Spring Security Checklist for New API Services

#### JWT / OAuth2 Resource Server
```
□ Validate aud  → use jwt.getAudience() (never raw claim cast)
□ Validate iss  → support both Azure v1 (sts.windows.net) and v2 formats
□ Validate exp/nbf → JwtValidators.createDefault() handles this automatically
□ Use NimbusJwtDecoder.withJwkSetUri() — avoid fromIssuerLocation() for testability
□ Set accessTokenAcceptedVersion: 2 in Azure manifest if you want v2 tokens only
□ Client must request scope api://{clientId}/.default — not a Graph/delegated scope
```

#### Security Configuration
```
□ Disable CSRF for stateless REST APIs (SessionCreationPolicy.STATELESS)
□ Permit /actuator/health without authentication
□ Layer defences: URL-level requestMatchers + method-level @PreAuthorize
□ Use @PreAuthorize at METHOD level (not class) — gives clear 401 vs 403 distinction
□ Add /api/debug/claims in dev — remove or guard before production
```

#### CORS
```
□ Configure via CorsConfigurationSource bean (not @CrossOrigin annotations)
□ Allowlist specific origins — never use "*" with credentials: true
□ Include Authorization in allowedHeaders
□ Include OPTIONS in allowedMethods
```

#### Secrets & Config
```
□ Never commit tenant ID / client ID / secrets to source control
□ Use ${ENV_VAR:local-default} pattern for local dev convenience
□ Use Azure Key Vault / GitHub Secrets / Spring Vault in production
```

#### Roles & Claims
```
□ Azure App Roles appear in the roles claim (NOT scp — that is delegated scopes)
□ Prefix role strings with ROLE_ in JwtAuthenticationConverter
□ Normalise case consistently: "Admin" → ROLE_ADMIN
□ Assign App Roles to users in Azure Portal → Enterprise Apps → Users and groups
□ Test with a user who has roles assigned before trusting any role-based logic
```

#### Testing
```
□ @MockitoBean JwtDecoder in every test class (prevents startup network calls to Azure)
□ Use .with(jwt().authorities(...)) for mock JWT injection in MockMvc tests
□ Cover 401 (no token), 403 (wrong role), 200 (correct role) for every endpoint
□ Keep test properties minimal: only jwk-set-uri + tenant-id + client-id
```

---

### Golden Rule

> **The first 401 is almost always an `aud` or `iss` mismatch.**  
> Decode the token at [jwt.ms](https://jwt.ms) and compare `aud` and `iss` against your config **before** touching any Spring Security code.
