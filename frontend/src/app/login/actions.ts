'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { login } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { readTokenClaims, SESSION_COOKIE } from '@/lib/token';

const loginSchema = z.object({
  email: z.email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe a senha.'),
});

export interface LoginState {
  error?: string;
  email?: string;
}

/** Only same-site relative paths, so `next` cannot become an open redirect. */
function safeNext(next: FormDataEntryValue | null): string {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
    ? next
    : '/reservations';
}

export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '');
  const parsed = loginSchema.safeParse({ email, password: formData.get('password') });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, email };

  const result = await login(parsed.data.email, parsed.data.password);
  if (!result.ok) return { error: errorMessage(result.error), email };

  const { accessToken } = result.data;
  const claims = readTokenClaims(accessToken);
  (await cookies()).set(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    // The cookie lives exactly as long as the token it carries.
    expires: claims ? new Date(claims.exp * 1000) : undefined,
  });

  redirect(safeNext(formData.get('next')));
}
