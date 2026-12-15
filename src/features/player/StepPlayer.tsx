import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Play, RotateCcw } from 'lucide-react';
import { repo } from '../../data';
import { useMediaUrl } from '../../data/hooks';
import { DEFAULT_SETTINGS, type Activity, type Session, type Step, type StepEventType } from '../../data/types';
import { effectiveStatus } from '../../services/insights';
import { playUrl, speak, stopSpeaking } from '../../services/speech';
import { useApp } from '../../services/appStore';
import { useActiveClient } from '../app/useActiveClient';
import { useDocumentTheme } from '../app/useDocumentTheme';
import { StepScreen } from './StepScreen';
import { Celebration } from './Celebration';
import { HelpDialog } from './HelpDialog';
import { MediaImage } from '../../ui/MediaImage';

type Phase = 'loading' | 'missing' | 'resume' | 'playing' | 'done';

export function StepPlayer() {
  const { activityId = '' } = useParams();
  const navigate = useNavigate();
  const client = useActiveClient();
  const settings = client?.settings ?? DEFAULT_SETTINGS;
  useDocumentTheme({ mode: 'user', theme: settings.theme, textSize: settings.textSize, reduceMotion: settings.reduceMotion });
  const announce = useApp((s) => s.announce);

  const [phase, setPhase] = useState<Phase>('loading');
  const [activity, setActivity] = useState<Activity | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [index, setIndex] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [workerName, setWorkerName] = useState('Your support worker');
  const session = useRef<Session | null>(null);
  const pending = useRef<Session | null>(null);
  const lastViewed = useRef('');

  const step = steps[index];
  const audioUrl = useMediaUrl(step?.audioId);

  const clientId = client?.id;

  // Load the activity and look for a session to resume. Keyed on the client's id, not the object,
  // because the client row is re-read after every write.
  useEffect(() => {
    if (!clientId) return;
    let alive = true;
    (async () => {
      const [a, s, open, worker] = await Promise.all([
        repo.getActivity(activityId),
        repo.listSteps(activityId),
        repo.openSessionFor(activityId, clientId),
        repo.getWorker(),
      ]);
      if (!alive) return;
      if (worker) setWorkerName(worker.name);
      if (!a || s.length === 0) return setPhase('missing');
      setActivity(a);
      setSteps(s);
      document.title = `${a.title}, StepWise`;
      if (open && effectiveStatus(open, new Date()) === 'in_progress' && open.currentPosition > 0 && open.currentPosition < s.length) {
        pending.current = open;
        setPhase('resume');
      } else {
        session.current = open && effectiveStatus(open, new Date()) === 'in_progress' ? open : await repo.startSession(activityId, clientId);
        setIndex(0);
        setPhase('playing');
      }
    })();
    return () => {
      alive = false;
      stopSpeaking();
    };
  }, [activityId, clientId]);

  const log = useCallback((type: StepEventType, stepId?: string) => {
    if (session.current && stepId) void repo.logEvent(session.current.id, stepId, type);
  }, []);

  const playAudio = useCallback(() => {
    if (!step) return;
    if (audioUrl) void playUrl(audioUrl);
    else void speak(`${step.title}. ${step.instruction}`, settings.speechRate);
    log('audio_played', step.id);
  }, [step, audioUrl, settings.speechRate, log]);

  // Each time a new step is shown: log it, save the place, announce it, and read it aloud if asked to.
  useEffect(() => {
    if (phase !== 'playing' || !step || !session.current) return;
    const key = `${session.current.id}:${index}`;
    if (lastViewed.current === key) return;
    lastViewed.current = key;
    log('viewed', step.id);
    void repo.setSessionPosition(session.current.id, index);
    announce(`Step ${index + 1} of ${steps.length}: ${step.title}. ${step.instruction}`);
    if (settings.autoPlayAudio) playAudio();
    else stopSpeaking();
  }, [phase, index, step, steps.length, settings.autoPlayAudio, playAudio, log, announce]);

  const next = useCallback(async () => {
    if (!step || !session.current) return;
    log('completed', step.id);
    if (index < steps.length - 1) {
      setIndex(index + 1);
    } else {
      stopSpeaking();
      await repo.finishSession(session.current.id, 'completed');
      setPhase('done');
    }
  }, [index, step, steps.length, log]);

  const back = useCallback(() => {
    if (index === 0 || !step) return;
    log('back', step.id);
    setIndex(index - 1);
  }, [index, step, log]);

  const repeat = () => {
    if (!step) return;
    log('repeated', step.id);
    playAudio();
  };

  // Arrow keys for keyboard and switch users. Never while a dialog is open.
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (helpOpen || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') void next();
      if (e.key === 'ArrowLeft' && !settings.simpleMode) back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, helpOpen, next, back, settings.simpleMode]);

  useEffect(() => {
    if (phase === 'done') document.getElementById('celebrate-title')?.focus();
  }, [phase]);

  const resume = async (fromStart: boolean) => {
    const open = pending.current!;
    if (fromStart) {
      await repo.finishSession(open.id, 'abandoned');
      session.current = await repo.startSession(activityId, client!.id);
      setIndex(0);
    } else {
      session.current = open;
      setIndex(open.currentPosition);
    }
    setPhase('playing');
  };

  const exit = () => {
    stopSpeaking();
    navigate('/');
  };

  if (phase === 'loading') return <main className="player-loading" aria-busy="true" />;

  if (phase === 'missing') {
    return (
      <main className="resume" id="main">
        <h1>This activity has no steps yet.</h1>
        <p className="resume-text">Your support worker can add them.</p>
        <button className="btn btn-primary" onClick={exit}>Back to my day</button>
      </main>
    );
  }

  if (phase === 'resume' && activity) {
    const at = pending.current!.currentPosition;
    return (
      <main className="resume" id="main">
        <MediaImage id={steps[at].imageId} alt={steps[at].altText} className="resume-photo" />
        <h1>Continue from step {at + 1}?</h1>
        <p className="resume-text">
          Last time you stopped at <strong>{steps[at].title}</strong>.
        </p>
        <div className="resume-actions">
          <button className="btn btn-secondary" onClick={() => void resume(true)}>
            <RotateCcw aria-hidden="true" />
            Start from step 1
          </button>
          <button className="btn btn-primary" onClick={() => void resume(false)} autoFocus>
            <Play aria-hidden="true" />
            Yes, continue from step {at + 1}
          </button>
        </div>
      </main>
    );
  }

  if (phase === 'done' && activity) return <Celebration title={activity.title} total={steps.length} onHome={exit} />;

  if (!activity || !step) return null;

  return (
    <main id="main" className="player-main">
      <StepScreen
        activityTitle={activity.title}
        step={step}
        index={index}
        total={steps.length}
        settings={settings}
        onExit={exit}
        onBack={back}
        onNext={() => void next()}
        onRepeat={repeat}
        onHelp={() => {
          log('help', step.id);
          stopSpeaking();
          setHelpOpen(true);
        }}
      />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} workerName={workerName} />
    </main>
  );
}
