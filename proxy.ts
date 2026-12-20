import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

const ADMIN_LOGIN_PATH = "/admin/login";

function isProtectedAdminPath(pathname: string): boolean {
  if (pathname === ADMIN_LOGIN_PATH) return false;
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isProtectedPreviewPath(pathname: string): boolean {
  return pathname === "/preview" || pathname.startsWith("/preview/");
}

/**
 * Next.js 16 Proxy for Supabase SSR cookie session refresh and route gating.
 * Note: Server Components, Server Actions, and Route Handlers MUST still
 * independently enforce authorization via `requireAdmin()` / `assertAdmin()`.
 */
export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Always validate identity with getUser() on the server (never getSession()).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAdminOrPreview =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/preview" ||
    pathname.startsWith("/preview/");

  if (isAdminOrPreview) {
    supabaseResponse.headers.set(
      "Cache-Control",
      "private, no-store, no-cache, must-revalidate"
    );
    supabaseResponse.headers.set("Pragma", "no-cache");
    supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  const requiresAdmin =
    isProtectedAdminPath(pathname) || isProtectedPreviewPath(pathname);

  if (requiresAdmin) {
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = ADMIN_LOGIN_PATH;
      loginUrl.searchParams.set("next", pathname);
      const redirectResponse = NextResponse.redirect(loginUrl);
      redirectResponse.headers.set(
        "Cache-Control",
        "private, no-store, no-cache, must-revalidate"
      );
      return redirectResponse;
    }

    const { data: isOwner, error: ownerError } = await supabase.rpc(
      "is_portfolio_owner"
    );

    if (ownerError || isOwner !== true) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = ADMIN_LOGIN_PATH;
      loginUrl.searchParams.set("error", "unauthorized");
      const redirectResponse = NextResponse.redirect(loginUrl);
      redirectResponse.headers.set(
        "Cache-Control",
        "private, no-store, no-cache, must-revalidate"
      );
      return redirectResponse;
    }
  }

  if (pathname === ADMIN_LOGIN_PATH && user) {
    const { data: isOwner } = await supabase.rpc("is_portfolio_owner");
    if (isOwner === true) {
      const adminUrl = request.nextUrl.clone();
      adminUrl.pathname = "/admin";
      adminUrl.search = "";
      const redirectResponse = NextResponse.redirect(adminUrl);
      redirectResponse.headers.set(
        "Cache-Control",
        "private, no-store, no-cache, must-revalidate"
      );
      return redirectResponse;
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
