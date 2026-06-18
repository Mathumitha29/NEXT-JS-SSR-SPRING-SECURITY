import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import type { JWT } from "next-auth/jwt";
import { SignJWT } from "jose";

// ─── Custom JWT helpers ────────────────────────────────────────────────────

function jwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET environment variable is not set");
  return new TextEncoder().encode(secret);
}

async function mintCustomToken(claims: {
  userName: string;
  email: string;
  group: string;
}): Promise<string> {
  return new SignJWT({
    userName: claims.userName,
    email:    claims.email,
    group:    claims.group,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(process.env.JWT_ISSUER ?? "webtools-nextjs")
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(jwtSecret());
}

/** Refresh the Entra ID access token using the stored refresh token */
async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    const url = `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/oauth2/v2.0/token`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.AZURE_AD_CLIENT_ID!,
        client_secret: process.env.AZURE_AD_CLIENT_SECRET!,
        grant_type: "refresh_token",
        refresh_token: (token.refreshToken as string) ?? "",
      }),
    });

    const refreshed = await response.json();
    if (!response.ok) throw refreshed;

    // Re-mint custom token with the same user claims
    const accessToken = await mintCustomToken({
      userName: token.name  ?? "",
      email:    token.email ?? "",
      group:    (token.group as string) ?? "Viewer",
    });

    return {
      ...token,
      accessToken,
      accessTokenExpires: Date.now() + 3_600_000,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      error: undefined,
    };
  } catch {
    return { ...token, error: "RefreshAccessTokenError" };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    MicrosoftEntraID({
      clientId: process.env.AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
      issuer: `https://login.microsoftonline.com/${process.env.AZURE_AD_TENANT_ID}/v2.0`,
      authorization: {
        params: {
          // If AZURE_AD_API_CLIENT_ID is set AND the "Expose an API" scope has been
          // configured in Azure Portal, request the custom API scope so the access
          // token's aud matches Spring Boot's expected audience.
          // Falls back to standard scopes so login still works during development.
          scope: process.env.AZURE_AD_API_CLIENT_ID
            ? `openid profile email offline_access api://${process.env.AZURE_AD_API_CLIENT_ID}/access_as_user`
            : "openid profile email offline_access",
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      // Initial sign-in: extract claims from Entra ID and mint a custom JWT
      if (account && profile) {
        const profileRoles = (profile as Record<string, unknown>)?.roles;
        const roles: string[] = Array.isArray(profileRoles)
          ? (profileRoles as string[])
          : [];

        const group = roles.includes("Admin")
          ? "Admin"
          : roles.includes("Viewer")
            ? "Viewer"
            : "Viewer";

        const accessToken = await mintCustomToken({
          userName: (profile.name  as string) ?? "",
          email:    (profile.email as string) ?? "",
          group,
        });

        return {
          ...token,
          accessToken,
          accessTokenExpires: Date.now() + 3_600_000,
          refreshToken: account.refresh_token,
          role: group,
          group,
        };
      }

      // Token still valid (60s buffer before actual expiry)
      if (Date.now() < ((token.accessTokenExpires as number) - 60_000)) {
        return token;
      }

      // Token expired — silently refresh Entra ID token and re-mint custom JWT
      return refreshAccessToken(token);
    },
    session({ session, token }) {
      session.accessToken = (token.accessToken ?? "") as string;
      session.user.role   = (token.role         ?? null) as string | null;
      session.error       = (token.error         ?? null) as string | null;
      return session;
    },
  },
});
