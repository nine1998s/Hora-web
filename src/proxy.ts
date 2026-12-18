import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { DEFAULT_LOCALE, isValidLocale } from "@/lib/i18n";

const BYPASS_PREFIXES = [
  "/api",
  "/_next",
  "/images",
  "/admin",
  "/astrologer",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    BYPASS_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split("/");
  const maybeLocale = segments[1];

  if (isValidLocale(maybeLocale)) {
    const response = NextResponse.next();
    response.cookies.set("NEXT_LOCALE", maybeLocale, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  }

  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  const targetLocale = isValidLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;

  // Map legacy /knowledge paths to /articles
  let rewrittenPath = pathname;
  if (pathname === "/knowledge") rewrittenPath = "/articles";
  else if (pathname.startsWith("/knowledge/")) {
    rewrittenPath = pathname.replace("/knowledge/", "/articles/");
  }

  const destination = new URL(
    `/${targetLocale}${rewrittenPath === "/" ? "" : rewrittenPath}${search}`,
    request.url
  );
  return NextResponse.redirect(destination);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
