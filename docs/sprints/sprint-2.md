# Sprint 2: Studio editor

**Goal:** Sam can build an activity from photos and voice notes in under 5 minutes.

| Story | Points | Status |
|---|---|---|
| PIN gate (PBKDF2, lockout) | 2 | Done |
| US-6 editor: photos (upload/camera, 1600px), voice notes, timer, safety note, required alt text | 8 | Done |
| US-7 reorder: drag, keyboard drag, move buttons, announcements | 5 | Done |
| Plain-language helper with one-click split | 3 | Done |
| Live preview using the real player component | 3 | Done |
| Duplicate, delete with undo, export/import JSON | 3 | Done |

**Retro:**
- Went well: reusing `StepScreen` in the preview means the preview cannot drift from the real player.
- To improve: two save races were found by e2e. A new step could receive typing meant for the previous one, and leaving the editor within 350 ms dropped an edit. Selection now changes immediately, and pending saves flush on unmount.
