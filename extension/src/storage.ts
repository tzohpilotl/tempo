import type { Project } from '../../frontend/src/types';
import type { StoredSession } from './timerState';

export const SESSION_KEY = 'tempo_timer_session';
const ORIGIN_KEY = 'tempo_origin';
const PROJECTS_KEY = 'tempo_projects';

export async function getSession(): Promise<StoredSession | null> {
  const stored = await chrome.storage.local.get(SESSION_KEY);
  return (stored[SESSION_KEY] as StoredSession | undefined) ?? null;
}

export async function setSession(session: StoredSession | null): Promise<void> {
  if (session) await chrome.storage.local.set({ [SESSION_KEY]: session });
  else await chrome.storage.local.remove(SESSION_KEY);
}

export async function getOrigin(): Promise<string | null> {
  const stored = await chrome.storage.local.get(ORIGIN_KEY);
  return (stored[ORIGIN_KEY] as string | undefined) ?? null;
}

export async function setOrigin(origin: string): Promise<void> {
  await chrome.storage.local.set({ [ORIGIN_KEY]: origin });
}

/** Last successfully loaded project list, so the picker still works when the server is unreachable. */
export async function getCachedProjects(): Promise<Project[]> {
  const stored = await chrome.storage.local.get(PROJECTS_KEY);
  return (stored[PROJECTS_KEY] as Project[] | undefined) ?? [];
}

export async function setCachedProjects(projects: Project[]): Promise<void> {
  await chrome.storage.local.set({ [PROJECTS_KEY]: projects });
}

/** Normalizes user input like "tempo.example.com/" to "https://tempo.example.com". Returns null if unusable. */
export function normalizeOrigin(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(/^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`);
    return u.origin;
  } catch {
    return null;
  }
}

/** Match patterns carry no port, so build one from protocol + hostname (Phase 1 finding). */
export function originPattern(origin: string): string {
  const u = new URL(origin);
  return `${u.protocol}//${u.hostname}/*`;
}
