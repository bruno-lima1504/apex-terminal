import { ROLES, type Role } from "./types";

export const SESSION_COOKIE = "apex_session";

export interface TokenClaims {
  userId: string;
  role: Role;
  /** Expiration, in seconds since epoch. */
  exp: number;
}

/**
 * Reads the claims of the access token WITHOUT verifying its signature.
 * Good enough to route the user and decide what to render; the API verifies
 * the signature on every request and remains the authority.
 * Runs both in the Edge middleware and in Node, so it only uses atob.
 */
export function readTokenClaims(token: string | undefined): TokenClaims | null {
  const payload = token?.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const claims = JSON.parse(json) as {
      sub?: unknown;
      role?: unknown;
      exp?: unknown;
    };
    if (
      typeof claims.sub !== "string" ||
      typeof claims.exp !== "number" ||
      !ROLES.includes(claims.role as Role)
    ) {
      return null;
    }
    return { userId: claims.sub, role: claims.role as Role, exp: claims.exp };
  } catch {
    return null;
  }
}

export function isExpired(claims: TokenClaims): boolean {
  return claims.exp * 1000 <= Date.now();
}
