import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // If authenticated and onboarding not done, redirect to onboarding
    // (except if already going to onboarding or API)
    if (
      token &&
      !token.onboardingCompleted &&
      path !== "/onboarding" &&
      !path.startsWith("/api") &&
      path !== "/auth"
    ) {
      return NextResponse.redirect(new URL("/onboarding", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;
        // Public paths
        if (
          path === "/" ||
          path === "/auth" ||
          path.startsWith("/api/auth") ||
          path.startsWith("/api/db")
        ) {
          return true;
        }
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
