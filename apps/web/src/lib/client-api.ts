"use client";

import { useAuth } from "./auth-store";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function clientFetch<T>(
  path: string,
  options: RequestInit = {},
  opts: { retry?: boolean } = { retry: true }
): Promise<T> {
  const state = useAuth.getState();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (state.accessToken) headers.Authorization = `Bearer ${state.accessToken}`;

  const res = await fetch(`${API_URL}/api/v1${path}`, { ...options, headers });

  if (res.status === 401 && state.refreshToken && opts.retry) {
    const ok = await tryRefresh(state.refreshToken);
    if (ok) return clientFetch<T>(path, options, { retry: false });
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? `Request failed (${res.status})`);
  }
  return body.data as T;
}

export async function tryRefresh(refreshToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const body = await res.json();
    if (res.ok && body.data) {
      useAuth.getState().setTokens(body.data);
      return true;
    }
    useAuth.getState().logout();
    return false;
  } catch {
    useAuth.getState().logout();
    return false;
  }
}
