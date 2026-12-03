import { describe, expect, it } from 'vitest';
import {
  badgeText, elapsedSeconds, finalPausedSeconds, msUntilNextBadgeChange, pause, resume, startSession,
} from './timerState';

const t = (s: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, 0) + s * 1000);

describe('timerState', () => {
  it('counts elapsed time from start', () => {
    const s = startSession(t(0), '', '');
    expect(elapsedSeconds(s, t(125))).toBe(125);
  });

  it('freezes elapsed while paused and excludes the gap after resume', () => {
    let s = startSession(t(0), '', '');
    s = pause(s, t(60));
    expect(elapsedSeconds(s, t(500))).toBe(60);
    s = resume(s, t(160));
    expect(s.pausedSeconds).toBe(100);
    expect(elapsedSeconds(s, t(200))).toBe(100);
  });

  it('pause and resume are idempotent', () => {
    const s = startSession(t(0), '', '');
    expect(resume(s, t(10))).toBe(s);
    const p = pause(s, t(10));
    expect(pause(p, t(20))).toBe(p);
  });

  it('folds an open pause gap into the final paused total (stop while paused)', () => {
    let s = startSession(t(0), '', '');
    s = pause(s, t(60));
    expect(finalPausedSeconds(s, t(90))).toBe(30);
    expect(finalPausedSeconds(startSession(t(0), '', ''), t(90))).toBe(0);
  });

  it('formats the badge', () => {
    let s = startSession(t(0), '', '');
    expect(badgeText(s, t(5 * 60 + 10))).toBe('5m');
    expect(badgeText(s, t(65 * 60))).toBe('1h05');
    s = pause(s, t(10));
    expect(badgeText(s, t(999))).toBe('II');
  });

  it('schedules the next badge change at the next elapsed minute', () => {
    const s = startSession(t(0), '', '');
    expect(msUntilNextBadgeChange(s, t(70))).toBe(50_000);
    expect(msUntilNextBadgeChange(s, t(120))).toBe(60_000);
  });
});
