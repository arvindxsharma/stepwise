import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ClientSettings, Step } from '../../data/types';
import { StepScreen } from '../player/StepScreen';

const FRAME_W = 1024;
const FRAME_H = 768;

/**
 * Renders the real StepScreen component inside a scaled tablet frame, with the client's own
 * theme and text size. What Sam sees here is exactly what Maya will see.
 */
export function LivePreview({ activityTitle, steps, index, onIndex, settings }: {
  activityTitle: string;
  steps: Step[];
  index: number;
  onIndex: (i: number) => void;
  settings: ClientSettings;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / FRAME_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const step = steps[index];
  return (
    <section className="preview" aria-labelledby="preview-h">
      <div className="preview-head">
        <h2 id="preview-h">Live preview</h2>
        <p className="preview-sub">What {activityTitle ? 'the client' : 'they'} will see, in their theme and text size.</p>
      </div>
      <div className="preview-device">
        <div ref={box} className="preview-viewport" style={{ height: FRAME_H * scale }}>
          {step ? (
            <div
              className="preview-frame"
              data-mode="user"
              data-theme={settings.theme}
              data-text={settings.textSize}
              style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})` }}
              aria-hidden="true"
              inert
            >
              <StepScreen activityTitle={activityTitle} step={step} index={index} total={steps.length} settings={settings} preview />
            </div>
          ) : (
            <p className="preview-empty">Add a step to see it here.</p>
          )}
        </div>
      </div>
      {step ? (
        <p className="visually-hidden" aria-live="polite">
          Previewing step {index + 1} of {steps.length}: {step.title || 'untitled'}.
        </p>
      ) : null}
      <div className="preview-nav">
        <button className="btn btn-secondary btn-sm" onClick={() => onIndex(index - 1)} disabled={index <= 0}>
          <ChevronLeft aria-hidden="true" />
          Previous step
        </button>
        <span className="preview-count">
          {steps.length ? `${index + 1} of ${steps.length}` : '0 steps'}
        </span>
        <button className="btn btn-secondary btn-sm" onClick={() => onIndex(index + 1)} disabled={index >= steps.length - 1}>
          Next step
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
