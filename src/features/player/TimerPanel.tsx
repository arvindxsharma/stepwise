import { Pause, Play, RotateCcw, TimerReset } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { chime } from '../../services/speech';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** A calm countdown. It never moves the person on by itself and is silent unless the client opts in. */
export function TimerPanel({ seconds, sound, inert = false }: { seconds: number; sound: boolean; inert?: boolean }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const endsAt = useRef(0);

  useEffect(() => {
    setLeft(seconds);
    setRunning(false);
    setStatus('');
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.round((endsAt.current - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        setRunning(false);
        setStatus('The time is up. You can go on when you are ready.');
        if (sound) chime();
      }
    }, 250);
    return () => clearInterval(tick);
  }, [running, sound]);

  const start = () => {
    const from = left === 0 ? seconds : left;
    endsAt.current = Date.now() + from * 1000;
    setLeft(from);
    setRunning(true);
    setStatus(`Timer started: ${fmt(from)}.`);
  };
  const pause = () => {
    setRunning(false);
    setStatus('Timer paused.');
  };

  const r = 52;
  const c = 2 * Math.PI * r;
  const frac = seconds ? left / seconds : 0;
  const done = left === 0;

  return (
    <div className={`timer${done ? ' timer-done' : ''}`}>
      <svg className="timer-ring" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="timer-track" />
        <circle cx="60" cy="60" r={r} className="timer-fill" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 60 60)" />
      </svg>
      <div className="timer-body">
        <p className="timer-time">
          <span className="visually-hidden">Time left: </span>
          {done ? 'Time is up' : fmt(left)}
        </p>
        <div className="timer-actions">
          {running ? (
            <button className="btn btn-secondary" onClick={pause} tabIndex={inert ? -1 : undefined}>
              <Pause aria-hidden="true" /> Pause
            </button>
          ) : (
            <button className="btn btn-secondary" onClick={start} tabIndex={inert ? -1 : undefined}>
              {done ? <RotateCcw aria-hidden="true" /> : left < seconds ? <Play aria-hidden="true" /> : <TimerReset aria-hidden="true" />}
              {done ? 'Start again' : left < seconds ? 'Keep going' : 'Start timer'}
            </button>
          )}
        </div>
      </div>
      <p className="visually-hidden" role="status">{status}</p>
    </div>
  );
}
