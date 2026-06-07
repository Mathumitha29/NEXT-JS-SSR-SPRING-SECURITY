import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";

type AuthType = "session" | "bearer" | "apiKey" | "basic" | "none";

interface AuthConfig {
  type: AuthType;
  token?: string;
  apiKeyName?: string;
  apiKeyValue?: string;
  apiKeyIn?: "header" | "query";
  username?: string;
  password?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { url, method, body, customHeaders, authConfig } = await request.json() as {
      url: string;
      method: string;
      body?: string;
      customHeaders?: Record<string, string>;
      authConfig?: AuthConfig;
    };

    if (!url || !method) {
      return Response.json({ error: "url and method are required" }, { status: 400 });
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(customHeaders ?? {}),
    };

    let finalUrl = url;

    const authType = authConfig?.type ?? "session";

    if (authType === "session") {
      const session = await auth();
      if (!session?.accessToken) {
        return Response.json({ error: "No session — please sign in" }, { status: 401 });
      }
      headers["Authorization"] = `Bearer ${session.accessToken}`;

    } else if (authType === "bearer") {
      const token = authConfig?.token?.trim();
      if (!token) return Response.json({ error: "Bearer token is required" }, { status: 400 });
      headers["Authorization"] = `Bearer ${token}`;

    } else if (authType === "apiKey") {
      const name = authConfig?.apiKeyName?.trim();
      const value = authConfig?.apiKeyValue ?? "";
      if (!name) return Response.json({ error: "API Key name is required" }, { status: 400 });
      if (authConfig?.apiKeyIn === "query") {
        const separator = finalUrl.includes("?") ? "&" : "?";
        finalUrl = `${finalUrl}${separator}${encodeURIComponent(name)}=${encodeURIComponent(value)}`;
      } else {
        headers[name] = value;
      }

    } else if (authType === "basic") {
      const username = authConfig?.username ?? "";
      const password = authConfig?.password ?? "";
      const encoded = Buffer.from(`${username}:${password}`).toString("base64");
      headers["Authorization"] = `Basic ${encoded}`;

    }
    // authType === "none" → no Authorization header added

    const start = Date.now();
    const upstream = await fetch(finalUrl, {
      method,
      headers,
      body: body?.trim() ? body : undefined,
      cache: "no-store",
    });
    const elapsed = Date.now() - start;

    const responseText = await upstream.text();
    const responseHeaders: Record<string, string> = {};
    upstream.headers.forEach((value, key) => { responseHeaders[key] = value; });

    return Response.json({
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
      body: responseText,
      elapsed,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Request failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
