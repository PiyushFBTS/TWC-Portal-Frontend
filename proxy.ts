import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login'];

/**
 * Sends signed-out visitors to the login page. This only checks that a session cookie exists;
 * the API verifies it, and checks role and store scope, on every request.
 */
export function proxy(req: NextRequest) {
  const hasSession = req.cookies.has('sat_access') || req.cookies.has('sat_refresh');
  if (hasSession || PUBLIC_PATHS.includes(req.nextUrl.pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = { matcher: ['/((?!api/|_next/|favicon.ico).*)'] };
