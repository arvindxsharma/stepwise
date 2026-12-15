import { CircleCheck, Scissors, TriangleAlert } from 'lucide-react';
import { checkInstruction, MAX_WORDS } from '../../services/plainLanguage';

/** Live feedback on instruction length and long words, with a one-click split into shorter steps. */
export function PlainLanguageHint({ id, text, onSplit }: { id: string; text: string; onSplit: (parts: string[]) => void }) {
  if (!text.trim()) {
    return (
      <p id={id} className="plain plain-idle">
        Aim for one action in {MAX_WORDS} words or fewer.
      </p>
    );
  }
  const r = checkInstruction(text);
  if (r.ok) {
    return (
      <p id={id} className="plain plain-ok">
        <CircleCheck aria-hidden="true" />
        {r.wordCount} words. Short and clear.
      </p>
    );
  }
  return (
    <div id={id} className="plain plain-warn">
      <TriangleAlert aria-hidden="true" />
      <div>
        {r.tooLong ? <p><strong>{r.wordCount} words.</strong> Try {MAX_WORDS} or fewer, one action per step.</p> : <p>{r.wordCount} words.</p>}
        {r.longWords.length ? (
          <p>
            Long {r.longWords.length === 1 ? 'word' : 'words'}: {r.longWords.map((w) => `“${w}”`).join(', ')}. Is there a shorter word?
          </p>
        ) : null}
        {r.suggestion && r.suggestion.length > 1 ? (
          <div className="plain-split">
            <p>Suggested split:</p>
            <ol>
              {r.suggestion.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSplit(r.suggestion!)}>
              <Scissors aria-hidden="true" />
              Split into {r.suggestion.length} steps
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
