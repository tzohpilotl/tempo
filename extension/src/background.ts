import { SESSION_KEY, getSession } from './storage';
import { badgeText, isPaused, msUntilNextBadgeChange } from './timerState';

/**
 * Keeps the toolbar badge in sync with the running session. The popup owns all
 * timer mutations (writes to chrome.storage.local); this only reacts. A service
 * worker can't hold a setInterval, so it re-arms a one-shot alarm for the next
 * whole elapsed minute each time it runs.
 */
const TICK = 'tick';

async function refresh(): Promise<void> {
  const session = await getSession();
  if (!session) {
    await chrome.action.setBadgeText({ text: '' });
    await chrome.alarms.clear(TICK);
    return;
  }
  const now = new Date();
  await chrome.action.setBadgeText({ text: badgeText(session, now) });
  await chrome.action.setBadgeBackgroundColor({ color: isPaused(session) ? '#78746e' : '#f05500' });
  if (isPaused(session)) await chrome.alarms.clear(TICK);
  else chrome.alarms.create(TICK, { when: Date.now() + msUntilNextBadgeChange(session, now) });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[SESSION_KEY]) void refresh();
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === TICK) void refresh();
});
chrome.runtime.onStartup.addListener(() => void refresh());
chrome.runtime.onInstalled.addListener(() => void refresh());
void refresh();
