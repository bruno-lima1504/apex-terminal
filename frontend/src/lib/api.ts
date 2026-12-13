import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "./session";
import type { ApiError } from "./types";

const API_URL = process.env.API_URL ?? "http://localhost:3333";

export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; error: ApiError };

/**
 * Server-side client for the Nest API. The token never reaches the browser:
 * it is read from the httpOnly cookie and sent as a Bearer header from here.
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit & { next?: NextFetchRequestConfig } = {},
): Promise<ApiResult<T>> {
  const session = await getSession();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    // Network failure (API down, DNS, connection reset): degrade to a typed
    // error the pages and forms already know how to show, instead of throwing.
    return {
      ok: false,
      error: {
        status: 503,
        code: "API_UNAVAILABLE",
        message: "API unreachable",
      },
    };
  }

  // The API rejected the token (expired, revoked or secret rotated).
  if (response.status === 401 && session) redirect("/logout");

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    return {
      ok: false,
      error: {
        status: response.status,
        code: body?.code,
        message: body?.message ?? response.statusText,
        errors: body?.errors,
      },
    };
  }
  return { ok: true, data: body as T };
}

export async function login(email: string, password: string) {
  return apiFetch<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}
