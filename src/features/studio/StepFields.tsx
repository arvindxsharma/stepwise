import { Copy, ShieldAlert, Timer, Trash2 } from 'lucide-react';
import type { Step } from '../../data/types';
import { PhotoPicker } from './PhotoPicker';
import { VoiceRecorder } from './VoiceRecorder';
import { PlainLanguageHint } from './PlainLanguageHint';

interface Props {
  step: Step;
  index: number;
  onChange: (patch: Partial<Step>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSplit: (parts: string[]) => void;
  canDelete: boolean;
}

export function StepFields({ step, index, onChange, onDuplicate, onDelete, onSplit, canDelete }: Props) {
  const id = step.id;
  const altMissing = !step.altText.trim();
  const titleMissing = !step.title.trim();
  return (
    <div className="step-editor" id={`step-editor-${id}`}>
      <div className="step-editor-grid">
        <div className="step-editor-media">
          <PhotoPicker label={`Photo for step ${index + 1}`} imageId={step.imageId} alt={step.altText} onChange={(imageId) => onChange({ imageId })} />
          <div className="field">
            <label htmlFor={`alt-${id}`}>Describe the photo</label>
            <input
              id={`alt-${id}`}
              className="input"
              value={step.altText}
              maxLength={160}
              onChange={(e) => onChange({ altText: e.target.value })}
              aria-invalid={altMissing || undefined}
              aria-describedby={`alt-hint-${id}`}
              required
            />
            <p id={`alt-hint-${id}`} className={altMissing ? 'field-error' : 'field-hint'}>
              {altMissing ? 'Needed for people who use a screen reader.' : 'Read by screen readers. Starts as the step name.'}
            </p>
          </div>
        </div>

        <div className="step-editor-words">
          <div className="field">
            <label htmlFor={`step-title-${id}`}>Step name</label>
            <input
              id={`step-title-${id}`}
              className="input"
              value={step.title}
              maxLength={60}
              placeholder="Put the bread in the toaster"
              onChange={(e) => {
                const title = e.target.value;
                // Keep alt text in step with the title until the worker writes their own.
                const syncAlt = !step.altText.trim() || step.altText === step.title;
                onChange(syncAlt ? { title, altText: title } : { title });
              }}
              aria-invalid={titleMissing || undefined}
              aria-describedby={titleMissing ? `title-err-${id}` : undefined}
            />
            {titleMissing ? <p id={`title-err-${id}`} className="field-error">Give this step a short name.</p> : null}
          </div>
          <div className="field">
            <label htmlFor={`instr-${id}`}>Instruction</label>
            <textarea
              id={`instr-${id}`}
              className="textarea"
              value={step.instruction}
              maxLength={300}
              placeholder="Drop the slice into the slot at the top."
              onChange={(e) => onChange({ instruction: e.target.value })}
              aria-describedby={`plain-${id}`}
            />
            <PlainLanguageHint id={`plain-${id}`} text={step.instruction} onSplit={onSplit} />
          </div>

          <div className="field">
            <span className="field-label" id={`voice-${id}`}>Voice note</span>
            <VoiceRecorder audioId={step.audioId} onChange={(audioId) => onChange({ audioId })} />
          </div>

          <div className="step-extras">
            <fieldset className="extra">
              <legend className="field-label">
                <Timer aria-hidden="true" className="inline-icon" /> Timer
              </legend>
              <label className="check">
                <input type="checkbox" checked={step.timerSeconds !== null} onChange={(e) => onChange({ timerSeconds: e.target.checked ? 60 : null })} />
                Show a countdown on this step
              </label>
              {step.timerSeconds !== null ? (
                <div className="field-row tight">
                  <div className="field">
                    <label htmlFor={`tm-${id}`}>Minutes</label>
                    <input id={`tm-${id}`} className="input" type="number" min={0} max={60} value={Math.floor(step.timerSeconds / 60)} onChange={(e) => onChange({ timerSeconds: Math.max(5, Math.min(60, Number(e.target.value) || 0) * 60 + (step.timerSeconds! % 60)) })} />
                  </div>
                  <div className="field">
                    <label htmlFor={`ts-${id}`}>Seconds</label>
                    <input id={`ts-${id}`} className="input" type="number" min={0} max={59} step={5} value={step.timerSeconds % 60} onChange={(e) => onChange({ timerSeconds: Math.max(5, Math.floor(step.timerSeconds! / 60) * 60 + Math.max(0, Math.min(59, Number(e.target.value) || 0))) })} />
                  </div>
                </div>
              ) : null}
            </fieldset>
            <div className="field extra">
              <label htmlFor={`safe-${id}`}>
                <ShieldAlert aria-hidden="true" className="inline-icon" /> Safety note (optional)
              </label>
              <input id={`safe-${id}`} className="input" value={step.safetyNote ?? ''} maxLength={120} placeholder="The toaster is hot." onChange={(e) => onChange({ safetyNote: e.target.value || null })} />
            </div>
          </div>

          <div className="step-editor-actions">
            <button type="button" className="btn btn-quiet btn-sm" onClick={onDuplicate}>
              <Copy aria-hidden="true" />
              Duplicate step
            </button>
            <button type="button" className="btn btn-quiet btn-sm danger-text" onClick={onDelete} disabled={!canDelete}>
              <Trash2 aria-hidden="true" />
              Delete step
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
