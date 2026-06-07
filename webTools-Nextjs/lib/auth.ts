import NextAuth from "next-auth";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import type { JWT } from "next-auth/jwt";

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

    return {
      ...token,
      accessToken: refreshed.access_token,
      accessTokenExpires: Date.now() + refreshed.expires_in * 1000,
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
    jwt({ token, account, profile }) {
      // Initial sign-in: persist tokens and expiry
      if (account) {
        const profileRoles = (profile as Record<string, unknown>)?.roles;
        const roles: string[] = Array.isArray(profileRoles)
          ? (profileRoles as string[])
          : [];

        return {
          ...token,
          accessToken: account.access_token,
          accessTokenExpires: account.expires_at
            ? account.expires_at * 1000
            : Date.now() + 3600 * 1000,
          refreshToken: account.refresh_token,
          role: roles.includes("Admin")
            ? "Admin"
            : roles.includes("Viewer")
              ? "Viewer"
              : null,
        };
      }

      // Token still valid (60s buffer before actual expiry)
      if (Date.now() < ((token.accessTokenExpires as number) - 60_000)) {
        return token;
      }

      // Token expired — silently refresh
      return refreshAccessToken(token);
    },
    session({ session, token }) {
      session.accessToken = (token.accessToken ?? "") as string;
      session.user.role = (token.role ?? null) as string | null;
      session.error = (token.error ?? null) as string | null;
      return session;
    },
  },
});
