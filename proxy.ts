import { type NextRequest, NextResponse } from "next/server";

// Quick check only: is there a session cookie at all? Whether it is valid is
// decided next to the data (lib/auth.ts) and in every Server Action.
// Keep in sync with SESSION_COOKIE in lib/session.ts.
const SESSION_COOKIE = "wedds_session";
const PUBLIC_PATHS = ["/sign-in", "/sign-up"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (isPublic || request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  const signIn = new URL("/sign-in", request.url);
  if (pathname !== "/") signIn.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(signIn);
}

export const config = {
  // Everything except Next.js internals and static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
