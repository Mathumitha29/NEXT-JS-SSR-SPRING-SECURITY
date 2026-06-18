import { auth } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

/**
 * Server-side fetch helper that attaches the Entra ID access token
 * as a Bearer header on every request to the Spring Boot backend.
 * Must only be called from Server Components or Server Actions.
 */
export async function apiFetch<T>(path: string): Promise<T> {
  const session = await auth();

  if (!session?.accessToken) {
    throw new Error("Unauthorized: no access token in session");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      "Content-Type": "application/json",
    },
    // Opt out of Next.js fetch caching — always fresh SSR data
    cache: "no-store",
  });

  console.log("bearer token:", session.accessToken);

  console.log("API URL:", `${API_BASE_URL}${path}`, "Status:", response.status);
  console.log("Response :", response);

  if (response.status === 401) {
    // WWW-Authenticate header tells us the exact JWT rejection reason (e.g. invalid_token, expired)
    const wwwAuth = response.headers.get("WWW-Authenticate") ?? "no header";
    console.error("401 WWW-Authenticate:", wwwAuth);
    throw new Error("Unauthorized: token is invalid or expired");
  }

  if (response.status === 403) {
    throw new Error("Forbidden: insufficient permissions");
  }

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}
