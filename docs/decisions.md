# Decisions

Changes to the original requirements, and the main technical choices, with the reason for each.

## Requirement changes

| # | Change | Why |
|---|--------|-----|
| D1 | `pin_hash` moved from `clients` to a new `workers` table, with `clients.worker_id` as a foreign key. | The PIN protects the Studio, which belongs to the support worker, not to the client. One worker (Sam) supports several clients. This is also the better relational design: one PIN per worker instead of one copy per client. |
| D2 | Added `pin_salt`, and hashing uses PBKDF2-SHA-256 (120,000 rounds), not a plain hash. | A 4-digit PIN has only 10,000 values. A plain SHA-256 could be reversed instantly. Salting plus key stretching is the minimum that is defensible. The PIN screen also locks for 30 seconds after 5 wrong tries. |
| D3 | Added `steps.alt_text` (required) and `sessions.current_position`. | Alt text is required by the spec but had no column. `current_position` makes "Continue from step 3?" one indexed read instead of replaying events. |
| D4 | Added a `meta` key/value table. | It holds device state: which client this tablet shows, and reminder snoozes. That state does not belong on any entity. |
| D5 | The last step's button says "Done, all finished" instead of "Done, next step". | There is no next step. Saying so avoids a broken promise for a literal reader. |
| D6 | A session left "in progress" for more than 12 hours counts as stopped at its current step. | Otherwise one forgotten session would hide the "stopped here" signal Sam needs (US-9) forever. |
| D7 | The timer never sounds unless the client's "Chime when a timer ends" setting is on, and it never moves to the next step. | The spec asks for no alarm unless enabled. Auto-advancing would break "no pressure" and WCAG 2.2.1. |
| D8 | Studio has its own light / dark / high-contrast switch. User mode follows the client's setting. | The worker's preference and the client's needs differ. The live preview always uses the client's theme, so Sam sees what Maya sees. |
| D9 | Help shows the worker's name and a calm message. It does not claim the worker has been told. | The app is fully offline, so it cannot honestly message anyone. "Your place is saved" is true; "Sam is on the way" would not be. The help press is logged for Insights. |
| D10 | In portrait on a tablet the photo takes about 45% of the screen area, not 50%. | With text at XL, keeping the instruction and all three buttons on one screen with no scrolling mattered more than the last 5%. In landscape the photo is more than half the width. |
| D11 | The schedule adds a "Just once" repeat option. | Appointments happen once. Without it, Sam would have to create and delete a daily rule. |
| D12 | The plain-language helper also offers a one-click "Split into N steps". | A warning alone leaves the work to Sam. A suggested split turns the warning into a 2-second fix. |

## Technical choices

- **Hash routing (`#/play/…`).** GitHub Pages has no server rewrites, and the PWA must open deep links offline. Hash URLs work on both with no 404 fallback trick.
- **Plain CSS with custom properties, not Tailwind.** Three themes × three text sizes × two modes all come from tokens on `<html>`. User-mode styles use `em`, so the Studio live preview renders the real player at the client's text size inside a scaled frame.
- **A repository interface between the UI and Dexie.** The UI never imports Dexie. `useRepoQuery` re-runs queries when the repository announces a write. A SQLite implementation (Qt or iOS) only needs to implement `Repository` and call its listeners.
- **Studio pages load lazily.** Charts and drag-and-drop are kept out of Maya's bundle. The service worker still precaches every chunk, so Studio works offline too.
- **Versions pinned for Node 20.15:** Vite 6, Vitest 3, TypeScript 5.7, vite-plugin-pwa 1.x, React Router 7, jsdom 26, @axe-core/playwright 4.10. Newer majors require Node 20.19 or 22.
- **`role="list"` on styled lists.** Safari and VoiceOver drop list semantics when `list-style: none` is set. The lint rule is configured to allow this deliberately.
- **Original illustrations.** The 15 seed pictures are hand-written SVG in one style (warm wall, ink outline, one teal accent, no text inside the image). They are not stock photos or third-party art.
