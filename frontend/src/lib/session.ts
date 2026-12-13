import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import {
  isExpired,
  readTokenClaims,
  SESSION_COOKIE,
  type TokenClaims,
} from "./token";

export interface Session extends TokenClaims {
  token: string;
}

/**
 * Current user, read from the httpOnly cookie. Wrapped in React `cache()` so
 * the layout, the page and the API helpers share one read per request.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const claims = readTokenClaims(token);
  if (!token || !claims || isExpired(claims)) return null;
  return { ...claims, token };
});

export function canOperate(session: Session | null): boolean {
  return session?.role === "AGENT" || session?.role === "ADMIN";
}
