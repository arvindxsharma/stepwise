import { ArrowLeft, ArrowRight, Check, Hand, House, TriangleAlert, Volume2 } from 'lucide-react';
import type { ClientSettings, Step } from '../../data/types';
import { MediaImage } from '../../ui/MediaImage';
import { ProgressStones, progressWords } from './ProgressStones';
import { TimerPanel } from './TimerPanel';

export interface StepScreenProps {
  activityTitle: string;
  step: Step;
  index: number;
  total: number;
  settings: ClientSettings;
  onExit?: () => void;
  onBack?: () => void;
  onRepeat?: () => void;
  onNext?: () => void;
  onHelp?: () => void;
  /** Studio live preview: same pixels, no behaviour, hidden from assistive tech. */
  preview?: boolean;
}

/** One step, one screen. Used by the player and, unchanged, by the Studio live preview. */
export function StepScreen({ activityTitle, step, index, total, settings, onExit, onBack, onRepeat, onNext, onHelp, preview }: StepScreenProps) {
  const last = index === total - 1;
  const tab = preview ? -1 : undefined;
  const headingId = preview ? undefined : 'step-title';
  return (
    <div className="player" data-preview={preview ? 'true' : undefined}>
      <header className="player-top">
        <button className="btn btn-quiet player-exit" onClick={onExit} tabIndex={tab}>
          <House aria-hidden="true" />
          My day
        </button>
        <p className="player-activity">{activityTitle}</p>
        <button className="btn btn-secondary player-help" onClick={onHelp} tabIndex={tab}>
          <Hand aria-hidden="true" />I need help
        </button>
      </header>

      <div className="player-progress">
        <p className="player-count">
          Step {index + 1} of {total}
        </p>
        <ProgressStones total={total} current={index} />
        <p className="player-remaining">{progressWords(total, index)}</p>
      </div>

      <div className="player-stage">
        <figure className="player-photo">
          <MediaImage id={step.imageId} alt={step.altText || step.title} />
        </figure>
        <div className="player-words">
          <h1 className="player-title" id={headingId} tabIndex={preview ? undefined : -1}>
            <span className="visually-hidden">Step {index + 1} of {total}: </span>
            {step.title}
          </h1>
          {step.instruction ? <p className="player-instruction">{step.instruction}</p> : null}
          {step.safetyNote ? (
            <div className="callout callout-caution player-safety">
              <TriangleAlert aria-hidden="true" />
              <p>
                <strong>Be careful. </strong>
                {step.safetyNote}
              </p>
            </div>
          ) : null}
          {step.timerSeconds && settings.showTimer ? <TimerPanel seconds={step.timerSeconds} sound={settings.timerSound} inert={preview} /> : null}
        </div>
      </div>

      <nav className="player-actions" aria-label="Step controls">
        {settings.simpleMode ? (
          <span className="player-action-spacer" />
        ) : (
          <button className="btn btn-secondary player-back" onClick={onBack} disabled={index === 0} tabIndex={tab}>
            <ArrowLeft aria-hidden="true" />
            Back
          </button>
        )}
        <button className="btn btn-secondary player-repeat" onClick={onRepeat} tabIndex={tab}>
          <Volume2 aria-hidden="true" />
          Hear it again
        </button>
        <button className="btn btn-primary player-next" onClick={onNext} tabIndex={tab}>
          {last ? <Check aria-hidden="true" /> : null}
          {last ? 'Done, all finished' : 'Done, next step'}
          {last ? null : <ArrowRight aria-hidden="true" />}
        </button>
      </nav>
    </div>
  );
}
