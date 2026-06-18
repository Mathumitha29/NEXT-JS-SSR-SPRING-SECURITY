import type { DefaultSession } from "next-auth";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    /** Entra ID access token forwarded to the Spring Boot backend */
    accessToken: string;
    /** Set to "RefreshAccessTokenError" when the refresh token has also expired */
    error: string | null;
    user: {
      /** Azure App Role assigned to the user: "Admin" | "Viewer" | null */
      role: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    accessTokenExpires?: number;
    refreshToken?: string;
    role?: string | null;
    group?: string | null;
    error?: string;
  }
}
