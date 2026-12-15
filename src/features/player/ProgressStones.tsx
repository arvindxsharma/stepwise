/**
 * Segmented progress: one stone per step. Shape and fill differ for done / current / to do,
 * so the bar reads without colour. The text beside it says the same in words.
 */
export function ProgressStones({ total, current }: { total: number; current: number }) {
  return (
    <div className="stones" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`stone ${i < current ? 'stone-done' : i === current ? 'stone-now' : 'stone-todo'}`}>
          {i < current ? (
            <svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          ) : null}
        </span>
      ))}
    </div>
  );
}

export function progressWords(total: number, current: number) {
  const remaining = total - current;
  return `${current} completed, ${remaining} remaining`;
}
