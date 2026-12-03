import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api';
import type { Project } from '../../../frontend/src/types';
import { capitalize, formatTime } from '../../../frontend/src/utils/text';
import {
  elapsedSeconds, finalPausedSeconds, isPaused, pause, resume, startSession,
  type StoredSession,
} from '../timerState';

interface Props {
  origin: string;
  projects: Project[];
  session: StoredSession | null;
  setSession: (next: StoredSession | null) => Promise<void>;
}

export default function Tracker({ origin, projects, session, setSession }: Props) {
  const [task, setTask] = useState(session?.taskDescription ?? '');
  const [projectId, setProjectId] = useState(session?.selectedProjectId ?? '');
  const [now, setNow] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pauseBtnRef = useRef<HTMLButtonElement>(null);

  const running = session !== null;
  const paused = session !== null && isPaused(session);

  useEffect(() => {
    if (!running || paused) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [running, paused]);

  // Same hardening as the web app: land focus on the reversible pause button so
  // a stray Enter/Space after starting can't commit the session via Stop.
  useEffect(() => {
    if (running) pauseBtnRef.current?.focus();
  }, [running]);

  const elapsed = session ? elapsedSeconds(session, now) : 0;

  // Edits made while running are written through so closing the popup keeps them.
  function changeTask(value: string) {
    setTask(value);
    if (session) void setSession({ ...session, taskDescription: value });
  }
  function changeProject(value: string) {
    setProjectId(value);
    if (session) void setSession({ ...session, selectedProjectId: value });
  }

  function start() {
    setError(null);
    setNow(new Date());
    void setSession(startSession(new Date(), task.trim(), projectId));
  }

  async function stop() {
    if (!session) return;
    const stoppedAt = new Date();
    const pausedSeconds = finalPausedSeconds(session, stoppedAt);
    setSaving(true);
    setError(null);
    try {
      await api.logSession(origin, {
        started_at: session.startedAt,
        stopped_at: stoppedAt.toISOString(),
        task_description: session.taskDescription.trim() || undefined,
        project_id: session.selectedProjectId || undefined,
        paused_seconds: pausedSeconds || undefined,
      });
      // Only clear after the server accepted it, so a failed save never loses the session.
      await setSession(null);
      setTask('');
      setProjectId('');
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? `Couldn't save: ${e.message}`
          : "Couldn't reach Tempo. Your session is still running — try Stop again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const busy = saving || saved;
  const toggleStartStop = () => { if (!busy) { if (running) void stop(); else start(); } };

  return (
    <div className="screen">
      <div className={`time ${running && !paused ? 'running' : ''}`}>{formatTime(elapsed)}</div>

      <input
        className="field"
        type="text"
        placeholder="What are you working on?"
        value={task}
        maxLength={500}
        disabled={saving}
        onChange={(e) => changeTask(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            // Keep Enter from following focus to the pause button and clicking it.
            e.preventDefault();
            toggleStartStop();
          }
        }}
      />
      <select
        className="field"
        value={projectId}
        disabled={saving}
        onChange={(e) => changeProject(e.target.value)}
      >
        <option value="">No project</option>
        {projects.map((p) => (
          <option key={p.project_id} value={p.project_id}>{capitalize(p.name)}</option>
        ))}
      </select>

      {error && <p className="error">{error}</p>}

      <div className="controls">
        {running && (
          <button
            ref={pauseBtnRef}
            className="btn btn-secondary round"
            disabled={busy}
            aria-label={paused ? 'Resume timer' : 'Pause timer'}
            title={paused ? 'Resume timer' : 'Pause timer'}
            onClick={() => session && void setSession(paused ? resume(session, new Date()) : pause(session, new Date()))}
          >
            {paused ? '▶' : '❚❚'}
          </button>
        )}
        <button
          className={`btn btn-primary round ${running ? 'stop' : ''}`}
          disabled={busy}
          aria-label={running ? 'Stop timer' : 'Start timer'}
          onClick={toggleStartStop}
        >
          {saving ? '…' : saved ? '✓' : running ? '■' : '▶'}
        </button>
      </div>

      {error && running && (
        <button className="link" onClick={() => { void setSession(null); setError(null); }}>
          Discard session
        </button>
      )}
    </div>
  );
}
