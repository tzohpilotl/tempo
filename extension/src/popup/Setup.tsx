import { useState } from 'react';
import { normalizeOrigin, originPattern, setOrigin } from '../storage';

interface Props {
  initialOrigin: string;
  /** Why we're showing this screen, e.g. "Tempo needs permission to reach …". */
  reason?: string;
  onConnected: () => void;
}

export default function Setup({ initialOrigin, reason, onConnected }: Props) {
  const [value, setValue] = useState(initialOrigin);
  const [error, setError] = useState<string | null>(null);

  async function connect() {
    const origin = normalizeOrigin(value);
    if (!origin) {
      setError('Enter your Tempo address, e.g. https://tempo.example.com');
      return;
    }
    try {
      // The permission request has to start synchronously in this click handler
      // (any await before it loses the user gesture, and Firefox rejects it).
      // Firefox also closes the popup when its permission prompt appears, so
      // code after the await may never run: kick off the origin save in the same
      // tick so it's persisted either way, and the next popup open sees it.
      const request = chrome.permissions.request({ origins: [originPattern(origin)] });
      const save = setOrigin(origin);
      const [granted] = await Promise.all([request, save]);
      if (!granted) {
        setError('Permission denied. Tempo needs access to your server to track sessions.');
        return;
      }
      onConnected();
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <div className="screen">
      <h1 className="title">Connect to Tempo</h1>
      <p className="muted">{reason ?? 'Enter the address of your Tempo web app.'}</p>
      <input
        className="field"
        type="text"
        value={value}
        placeholder="https://tempo.example.com"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') void connect(); }}
        autoFocus
      />
      {error && <p className="error">{error}</p>}
      <button className="btn btn-primary" onClick={() => void connect()}>Connect</button>
    </div>
  );
}
