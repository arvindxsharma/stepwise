# Sprint 3: Scheduling, insights, offline, quality

**Goal:** the routine runs itself, Sam can see where Maya gets stuck, and the app is ready to demo.

| Story | Points | Status |
|---|---|---|
| US-8 schedules (once/daily/weekdays/custom), weekly calendar | 5 | Done |
| US-4 reminder banner, snooze 10 minutes, notification with explanation first | 3 | Done |
| US-9 insights: completion, time per step, most repeated, stops, help, history | 5 | Done |
| US-10 PWA precache, installable, offline e2e | 3 | Done |
| Per-client accessibility settings with preview, demo reset | 3 | Done |
| Tests: 33 unit/component (with axe), Playwright journey + offline + axe in 3 themes; CI | 5 | Done |

**Retro:**
- Went well: axe in Playwright across light/dark/contrast caught nothing new, because tokens were contrast-checked up front.
- To improve: code-split Studio (Recharts) out of Maya's bundle, which is done. Next: usability sessions from `docs/usability-test-plan.md`.

**Next sprint candidates:**
- Sync between Sam's device and Maya's tablet (would need a small ASP.NET Core API).
- Picture-based PIN for clients.
- French UI strings.
