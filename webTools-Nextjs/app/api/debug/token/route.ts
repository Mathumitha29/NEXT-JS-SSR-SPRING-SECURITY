import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * Debug endpoint — decodes the JWT payload (no signature verification)
 * and returns the claims so you can inspect `aud`, `iss`, `roles`, `exp`.
 * REMOVE THIS ENDPOINT before deploying to production.
 */
export async function GET() {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "No access token in session" }, { status: 401 });
  }

  try {
    // Decode payload without verifying signature (diagnostic only)
    const parts = session.accessToken.split(".");
    if (parts.length !== 3) {
      return NextResponse.json({ error: "Token is not a valid JWT" }, { status: 400 });
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf-8"),
    );

    return NextResponse.json({
      aud: payload.aud,
      iss: payload.iss,
      roles: payload.roles ?? null,
      scp: payload.scp ?? null,
      appid: payload.appid ?? null,
      exp: payload.exp ? new Date(payload.exp * 1000).toISOString() : null,
      name: payload.name ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Failed to decode token" }, { status: 500 });
  }
}
