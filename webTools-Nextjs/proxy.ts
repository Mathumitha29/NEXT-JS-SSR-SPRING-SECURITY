import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

/**
 * Route → minimum required role (undefined = any authenticated user)
 */
const ROLE_PROTECTED_ROUTES: Record<string, string> = {
  "/admin": "Admin",
  "/view": "Viewer",
};

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const pathname = nextUrl.pathname;

  // Redirect unauthenticated users to the Entra ID sign-in page
  if (!session) {
    const signInUrl = new URL("/api/auth/signin", nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Role-based route protection
  for (const [route, requiredRole] of Object.entries(ROLE_PROTECTED_ROUTES)) {
    if (pathname.startsWith(route) && session.user?.role !== requiredRole) {
      return NextResponse.redirect(new URL("/403", nextUrl.origin));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/view/:path*",
    "/menu/:path*",
    "/profile/:path*",
    "/api-tester/:path*",
  ],
};
