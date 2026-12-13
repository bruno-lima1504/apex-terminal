import { type NextRequest, NextResponse } from 'next/server';
import { isExpired, readTokenClaims, SESSION_COOKIE } from './lib/token';

/**
 * Route protection: without a valid (present and not expired) session cookie,
 * /reservations/* redirects to /login, remembering where the user was going.
 * A signed-in user visiting /login goes straight to the reservations.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const claims = readTokenClaims(request.cookies.get(SESSION_COOKIE)?.value);
  const signedIn = claims !== null && !isExpired(claims);

  if (pathname === '/login') {
    return signedIn
      ? NextResponse.redirect(new URL('/reservations', request.url))
      : NextResponse.next();
  }

  if (!signedIn) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') loginUrl.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === '/') {
    return NextResponse.redirect(new URL('/reservations', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/reservations/:path*'],
};
