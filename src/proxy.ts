import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth/auth";
import { locales, defaultLocale, type Locale } from "@/lib/constants";

const PUBLIC_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/forbidden",
  "/api/auth",
  "/reference",
];

function stripLocale(pathname: string): string {
  for (const l of locales) {
    if (pathname === `/${l}`) return "/";
    if (pathname.startsWith(`/${l}/`)) return pathname.slice(l.length + 1);
  }
  return pathname;
}

function isPublicPath(pathname: string): boolean {
  const p = stripLocale(pathname);
  return PUBLIC_PATHS.some((x) => p === x || p.startsWith(x + "/"));
}

function getLocale(request: NextRequest): Locale {
  const { pathname } = request.nextUrl;
  const fromPath = locales.find(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );
  if (fromPath) return fromPath;

  const cookieLocale = request.cookies.get("locale")?.value;
  if (cookieLocale && locales.includes(cookieLocale as Locale))
    return cookieLocale as Locale;

  return defaultLocale;
}

function withLocaleCookie(
  response: NextResponse,
  request: NextRequest,
  locale: Locale,
) {
  if (request.cookies.get("locale")?.value !== locale) {
    response.cookies.set("locale", locale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const locale = getLocale(request);

  if (!isPublicPath(pathname)) {
    const session = await auth.api.getSession({ headers: request.headers });

    if (!session?.user) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname + search);
      return withLocaleCookie(NextResponse.redirect(loginUrl), request, locale);
    }
  }

  return withLocaleCookie(NextResponse.next(), request, locale);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico|css|js|map|txt|woff2?)$).*)",
  ],
};
