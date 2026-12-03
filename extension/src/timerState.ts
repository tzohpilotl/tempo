/**
 * Pure timer-session logic, shared by the popup and the background script.
 * Mirrors the web app's context/timer.tsx model: a session is a startedAt, an
 * accumulated pausedSeconds total, and a pausedSince timestamp while paused.
 * The backend only ever learns about it once, at stop, via POST /tracking.
 */
export interface StoredSession {
  startedAt: string;
  taskDescription: string;
  selectedProjectId: string;
  pausedSeconds: number;
  /** Set while currently paused; null otherwise. */
  pausedSince: string | null;
}

export function startSession(now: Date, taskDescription: string, selectedProjectId: string): StoredSession {
  return {
    startedAt: now.toISOString(),
    taskDescription,
    selectedProjectId,
    pausedSeconds: 0,
    pausedSince: null,
  };
}

const secondsBetween = (from: string, to: Date): number =>
  Math.floor((to.getTime() - new Date(from).getTime()) / 1000);

export function isPaused(s: StoredSession): boolean {
  return s.pausedSince !== null;
}

/** Active (net) seconds: frozen at the moment the pause began while paused. */
export function elapsedSeconds(s: StoredSession, now: Date): number {
  const ref = s.pausedSince ? new Date(s.pausedSince) : now;
  return Math.max(0, secondsBetween(s.startedAt, ref) - s.pausedSeconds);
}

export function pause(s: StoredSession, now: Date): StoredSession {
  if (isPaused(s)) return s;
  return { ...s, pausedSince: now.toISOString() };
}

export function resume(s: StoredSession, now: Date): StoredSession {
  if (!s.pausedSince) return s;
  return { ...s, pausedSeconds: s.pausedSeconds + secondsBetween(s.pausedSince, now), pausedSince: null };
}

/** paused_seconds total to send at stop, folding in a still-open pause gap. */
export function finalPausedSeconds(s: StoredSession, now: Date): number {
  return resume(s, now).pausedSeconds;
}

/** Toolbar badge text: whole minutes, then h+mm, or a pause marker. Kept short (badges clip ~4 chars). */
export function badgeText(s: StoredSession, now: Date): string {
  if (isPaused(s)) return 'II';
  const minutes = Math.floor(elapsedSeconds(s, now) / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

/** Milliseconds until the badge text next changes (the next whole elapsed minute). */
export function msUntilNextBadgeChange(s: StoredSession, now: Date): number {
  const intoMinute = elapsedSeconds(s, now) % 60;
  return (60 - intoMinute) * 1000;
}
