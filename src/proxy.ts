
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase public environment variables.");
  }

  let response = NextResponse.next({
    request,
  });

  const cookiesToSet: {
    name: string;
    value: string;
    options: Record<string, unknown>;
  }[] = [];

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesFromSupabase) {
          cookiesFromSupabase.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);

            cookiesToSet.push({
              name,
              value,
              options: options as Record<string, unknown>,
            });
          });

          response = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(
              name,
              value,
              options as Parameters<typeof response.cookies.set>[2]
            );
          });
        },
      },
    }
  );

  // Validate the user and refresh the session if necessary.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const authenticatedUser = error ? null : user;

  const pathname = request.nextUrl.pathname;

  const isAuthPage =
    pathname === "/login" || pathname === "/signup";

  const isProtectedRoute =
    pathname === "/" ||
    pathname.startsWith("/documents") ||
    pathname.startsWith("/chats") ||
    pathname.startsWith("/chat");

  // Redirect unauthenticated users to login.
  if (!authenticatedUser && isProtectedRoute) {
    const redirectUrl = new URL("/login", request.url);

    const nextPath = `${pathname}${request.nextUrl.search}`;

    redirectUrl.searchParams.set("next", nextPath);

    const redirectResponse = NextResponse.redirect(redirectUrl);

    // Preserve refreshed or updated Supabase cookies.
    cookiesToSet.forEach(({ name, value, options }) => {
      redirectResponse.cookies.set(
        name,
        value,
        options as Parameters<typeof redirectResponse.cookies.set>[2]
      );
    });

    return redirectResponse;
  }

  // Redirect authenticated users away from login/signup.
  if (authenticatedUser && isAuthPage) {
    const redirectResponse = NextResponse.redirect(
      new URL("/", request.url)
    );

    cookiesToSet.forEach(({ name, value, options }) => {
      redirectResponse.cookies.set(
        name,
        value,
        options as Parameters<typeof redirectResponse.cookies.set>[2]
      );
    });

    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
