/** Three stepping stones rising left to right: one step, then the next. */
export function BrandMark({ className = 'brand-mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="14" fill="var(--primary)" />
      <ellipse cx="13" cy="34" rx="6" ry="4.2" fill="var(--on-primary)" opacity="0.55" />
      <ellipse cx="24" cy="26" rx="6" ry="4.2" fill="var(--on-primary)" opacity="0.8" />
      <ellipse cx="35" cy="17" rx="6" ry="4.2" fill="var(--sun)" />
    </svg>
  );
}
