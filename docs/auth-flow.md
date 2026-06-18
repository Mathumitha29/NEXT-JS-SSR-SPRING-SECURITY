# Authentication & API Flow

```mermaid
sequenceDiagram
    autonumber
    actor Browser as Browser (Client)
    participant NS as Next.js SSR
    participant NA as NextAuth
    participant MS as Microsoft SSO
    participant BE as Spring Boot API

    Browser->>NS: Click Login
    NS->>NA: signIn microsoft-entra-id
    NA-->>Browser: 302 Redirect to Microsoft SSO login page

    Browser->>MS: Enter credentials / MFA
    MS-->>NA: Callback with ID Token and Access Token

    NA->>BE: POST /auth/validate with ID Token
    note over NA,BE: NextAuth JWT callback calls BE to validate user group

    alt Valid SSO token and authorised group
        BE-->>NA: 200 OK with customToken WP JWT
        NA->>NA: Store customToken in NextAuth session
        NA-->>NS: Session created
        NS-->>Browser: 302 Redirect to /dashboard

        rect rgb(230, 245, 255)
            note over Browser,BE: Client-side calls go directly to Spring Boot
            Browser->>NS: GET /api/session to retrieve customToken
            NS-->>Browser: customToken WP JWT

            Browser->>BE: GET /api/userinfo with Bearer WP Token
            BE-->>Browser: 200 OK name, email, group

            Browser->>BE: GET /api/summary with Bearer WP Token
            BE-->>Browser: 200 OK summary data

            Browser->>BE: GET /api/menu with Bearer WP Token
            BE-->>Browser: 200 OK menu items
        end

    else Invalid SSO token or unauthorised group
        BE-->>NA: 401 Unauthorized
        NA-->>NS: Auth error
        NS-->>Browser: 302 Redirect to /403 Unauthorized page
    end
```

---

## Component Responsibilities

| Layer | Role |
|---|---|
| **Browser** | Initiates login, holds NextAuth session cookie, makes all post-login API calls directly to Spring Boot |
| **Next.js SSR** | Server-renders the initial page shell, exposes session token via `/api/session` |
| **NextAuth** | Manages OAuth flow, calls BE for group validation, stores custom token in session |
| **Microsoft SSO** | Authenticates user identity, issues ID Token |
| **Spring Boot API** | Validates ID Token + group, issues custom WP JWT, serves protected data |

## Token Lifecycle

```
Microsoft SSO
  └─ ID Token ──▶ NextAuth JWT callback (SSR)
                      └─ POST /auth/validate (ID Token)
                              └─ Spring Boot validates & returns Custom WP Token
                                      └─ Stored in NextAuth session (SSR)
                                              └─ Browser fetches token via /api/session
                                                      └─ Used as Bearer on all client-side /api/* calls
                                                              └─ Browser → Spring Boot directly
```
