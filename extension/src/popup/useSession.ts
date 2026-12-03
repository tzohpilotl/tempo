import { useCallback, useEffect, useState } from 'react';
import { SESSION_KEY, getSession, setSession } from '../storage';
import type { StoredSession } from '../timerState';

/**
 * The persisted running session. `undefined` while the first read is in flight,
 * `null` when nothing is running. Updates apply locally first (so the UI never
 * lags the async storage write) and are persisted for the background script.
 */
export function useSession(): [StoredSession | null | undefined, (next: StoredSession | null) => Promise<void>] {
  const [session, setLocal] = useState<StoredSession | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void getSession().then((s) => { if (!cancelled) setLocal(s); });
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes[SESSION_KEY]) {
        setLocal((changes[SESSION_KEY].newValue as StoredSession | undefined) ?? null);
      }
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => {
      cancelled = true;
      chrome.storage.onChanged.removeListener(onChanged);
    };
  }, []);

  const update = useCallback(async (next: StoredSession | null) => {
    setLocal(next);
    await setSession(next);
  }, []);

  return [session, update];
}
