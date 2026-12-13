import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/token';

async function logout(request: Request) {
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.redirect(new URL('/login', request.url), { status: 303 });
}

/** POST: the "Sair" button. GET: redirect target when the API rejects the token. */
export { logout as GET, logout as POST };
