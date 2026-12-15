import { House } from 'lucide-react';

/** A quiet moment of praise. Gentle rings, no confetti, nothing flashing; static when motion is reduced. */
export function Celebration({ title, total, onHome }: { title: string; total: number; onHome: () => void }) {
  return (
    <main className="celebrate" id="main">
      <div className="celebrate-art" aria-hidden="true">
        <span className="ring ring-1" />
        <span className="ring ring-2" />
        <svg viewBox="0 0 120 120" className="celebrate-check">
          <circle cx="60" cy="60" r="56" fill="var(--primary)" />
          <path d="M34 62l17 17 36-38" fill="none" stroke="var(--on-primary)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h1 className="celebrate-title" tabIndex={-1} id="celebrate-title">
        You did it!
      </h1>
      <p className="celebrate-text">
        You finished {title}. All {total} steps are done.
      </p>
      <button className="btn btn-primary celebrate-home" onClick={onHome}>
        <House aria-hidden="true" />
        Back to my day
      </button>
    </main>
  );
}
