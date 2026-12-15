import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Square, Trash2 } from 'lucide-react';
import { repo } from '../../data';
import { useMediaUrl } from '../../data/hooks';
import type { ID } from '../../data/types';

const MAX_SECONDS = 60;
type State = 'idle' | 'recording' | 'saving';

/** Record, play and re-record a voice note with MediaRecorder. A familiar voice helps many people follow along. */
export function VoiceRecorder({ audioId, onChange }: { audioId: ID | null; onChange: (id: ID | null) => void }) {
  const [state, setState] = useState<State>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useMediaUrl(audioId);
  const supported = typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;

  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  useEffect(() => {
    if (state !== 'recording') return;
    const t = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_SECONDS) recorder.current?.stop();
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [state]);

  const start = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState('saving');
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        onChange(await repo.putMedia('audio', blob));
        setState('idle');
      };
      recorder.current = rec;
      setSeconds(0);
      rec.start();
      setState('recording');
    } catch {
      setError('The microphone is not available. Check that this browser may use it, then try again.');
    }
  };

  const togglePlay = () => {
    if (!url) return;
    if (playing) {
      audio.current?.pause();
      return;
    }
    const a = new Audio(url);
    audio.current = a;
    a.onended = () => setPlaying(false);
    a.onpause = () => setPlaying(false);
    void a.play().then(() => setPlaying(true));
  };

  if (!supported) {
    return <p className="field-hint">Voice notes need a browser with microphone recording. The step will be read aloud by the device instead.</p>;
  }

  return (
    <div className="recorder" role="group" aria-label="Voice note">
      {state === 'recording' ? (
        <>
          <span className="rec-live" role="status">
            <span className="rec-dot" aria-hidden="true" />
            Recording {seconds}s of {MAX_SECONDS}s
          </span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => recorder.current?.stop()}>
            <Square aria-hidden="true" />
            Stop
          </button>
        </>
      ) : audioId ? (
        <>
          <button type="button" className="btn btn-secondary btn-sm" onClick={togglePlay} aria-pressed={playing}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? 'Pause' : 'Play voice note'}
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => void start()}>
            <RotateCcw aria-hidden="true" />
            Re-record
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => onChange(null)}>
            <Trash2 aria-hidden="true" />
            Remove
          </button>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void start()} disabled={state === 'saving'}>
            <Mic aria-hidden="true" />
            Record voice note
          </button>
          <span className="field-hint">No recording yet. The device will read the words aloud.</span>
        </>
      )}
      {error ? <p className="field-error" role="alert">{error}</p> : null}
    </div>
  );
}
