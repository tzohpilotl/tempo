import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { getCachedProjects, getOrigin, originPattern, setCachedProjects } from '../storage';
import type { Project } from '../../../frontend/src/types';
import Setup from './Setup';
import Tracker from './Tracker';
import { useSession } from './useSession';

type View =
  | { kind: 'loading' }
  | { kind: 'setup'; origin: string; reason?: string }
  | { kind: 'loggedOut'; origin: string }
  | { kind: 'unreachable'; origin: string; projects: Project[] }
  | { kind: 'ready'; origin: string; projects: Project[] };

// Optional build-time default so a self-hosted build can pre-fill its own server.
const DEFAULT_ORIGIN: string = import.meta.env.VITE_TEMPO_URL ?? '';

export default function App() {
  const [view, setView] = useState<View>({ kind: 'loading' });
  const [session, setSession] = useSession();

  const load = useCallback(async () => {
    setView({ kind: 'loading' });
    const origin = await getOrigin();
    if (!origin) {
      setView({ kind: 'setup', origin: DEFAULT_ORIGIN });
      return;
    }
    const hasAccess = await chrome.permissions.contains({ origins: [originPattern(origin)] });
    if (!hasAccess) {
      setView({ kind: 'setup', origin, reason: `Tempo needs permission to reach ${origin}.` });
      return;
    }
    try {
      await api.me(origin);
      const projects = await api.projects(origin);
      void setCachedProjects(projects);
      setView({ kind: 'ready', origin, projects });
    } catch (e) {
      setView(e instanceof ApiError && e.status === 401
        ? { kind: 'loggedOut', origin }
        : { kind: 'unreachable', origin, projects: await getCachedProjects() });
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // A running session is shown even before the network check finishes, but we
  // still wait for the first storage read so Tracker's draft state starts correct.
  if (view.kind === 'loading' || session === undefined) return <div className="screen muted">Loading…</div>;

  if (view.kind === 'setup') {
    return <Setup initialOrigin={view.origin} reason={view.reason} onConnected={() => void load()} />;
  }

  if (view.kind === 'loggedOut') {
    return (
      <div className="screen">
        <h1 className="title">Log in to Tempo</h1>
        <p className="muted">The extension uses your Tempo web login. Log in there, then come back.</p>
        <a className="btn btn-primary" href={view.origin} target="_blank" rel="noreferrer">Open Tempo</a>
        <button className="btn btn-secondary" onClick={() => void load()}>I've logged in</button>
      </div>
    );
  }

  if (view.kind === 'unreachable' && !session) {
    return (
      <div className="screen">
        <h1 className="title">Can't reach Tempo</h1>
        <p className="muted">{view.origin} didn't respond. Check your connection.</p>
        <button className="btn btn-primary" onClick={() => void load()}>Retry</button>
        <button className="link" onClick={() => setView({ kind: 'setup', origin: view.origin })}>Change server</button>
      </div>
    );
  }

  // Either ready, or unreachable with a running session: keep the controls
  // usable (pause/resume work offline; Stop fails with a retry message).
  return (
    <>
      {view.kind === 'unreachable' && (
        <div className="banner">
          Can't reach {view.origin}. Your session keeps counting.
          <button className="link" onClick={() => void load()}>Retry</button>
        </div>
      )}
      <Tracker origin={view.origin} projects={view.projects} session={session} setSession={setSession} />
      <footer className="footer">
        <a href={view.origin} target="_blank" rel="noreferrer">Open Tempo ↗</a>
        <button className="link" onClick={() => setView({ kind: 'setup', origin: view.origin })}>Change server</button>
      </footer>
    </>
  );
}
