import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export async function GET() {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json(
      { error: "Unauthorized: no active session" },
      { status: 401 },
    );
  }

  // Both access token and refresh token have expired — user must re-login
  if (session.error === "RefreshAccessTokenError") {
    return NextResponse.json(
      { error: "Session expired: please sign in again", reauth: true },
      { status: 401 },
    );
  }

  const response = await fetch(`${API_BASE_URL}/api/userInfo`, {
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  console.log("API URL:", `${API_BASE_URL}/api/userInfo`, "Status:", response.status);

  if (response.status === 401) {
    return NextResponse.json(
      { error: "Unauthorized: token is invalid or expired" },
      { status: 401 },
    );
  }

  if (response.status === 403) {
    return NextResponse.json(
      { error: "Forbidden: insufficient permissions" },
      { status: 403 },
    );
  }

  if (!response.ok) {
    return NextResponse.json(
      { error: `Upstream error: ${response.status} ${response.statusText}` },
      { status: response.status },
    );
  }

  const data = await response.json();
  return NextResponse.json(data);
}
