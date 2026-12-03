import type { Project, TrackingEvent, User } from '../../frontend/src/types';

/**
 * Minimal API client for the extension. Deliberately not the web app's
 * api/client.ts: that one drags in the IndexedDB offline cache/queue and push
 * utilities, which the popup doesn't need (offline is Phase 3). Auth is the
 * browser's own session cookie, sent via credentials: "include" (Phase 1).
 */
export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(origin: string, path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${origin}/api${path}`, {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new ApiError(res.status, message ?? res.statusText);
  }
  return (await res.json()) as T;
}

export interface LogSessionPayload {
  started_at: string;
  stopped_at: string;
  task_description?: string;
  project_id?: string;
  paused_seconds?: number;
}

export const api = {
  me: (origin: string) => request<User>(origin, '/auth/me'),
  projects: (origin: string) => request<Project[]>(origin, '/projects'),
  logSession: (origin: string, payload: LogSessionPayload) =>
    request<TrackingEvent>(origin, '/tracking', { method: 'POST', body: JSON.stringify(payload) }),
};
