# StepWise

**One calm step at a time.** StepWise is an offline-first Progressive Web App that guides people with memory or planning challenges through everyday activities, such as making toast, getting ready for the bus or taking out the recycling. Support workers build each guide from their own photos and voice, schedule it, and see which step is hard.

![Today screen: a greeting, the date, and the day's activities on a gentle timeline with Done, In progress and Not started statuses](docs/screenshots/today.png)

- **Try it:** `npm install && npm run dev`, then open http://localhost:5180. Studio PIN for the demo: **1234**.
- **Stack:** React 19, TypeScript (strict), Vite 6, Dexie (IndexedDB), @dnd-kit, Recharts, Zustand, React Router, vite-plugin-pwa.
- **Quality:** WCAG 2.2 AA (AAA contrast in user mode), axe in unit and end-to-end tests across light, dark and high-contrast themes, and GitHub Actions CI.

---

## Contents

1. [The problem](#the-problem)
2. [Personas](#personas)
3. [User stories and acceptance criteria](#user-stories-and-acceptance-criteria)
4. [Screenshots](#screenshots)
5. [Architecture](#architecture)
6. [Data model](#data-model)
7. [Accessibility decisions](#accessibility-decisions)
8. [Test strategy](#test-strategy)
9. [Native ports: Qt 6 / C++ and Swift / SwiftUI](#native-ports-qt-6--c-and-swift--swiftui)
10. [Running, building, deploying](#running-building-deploying)
11. [Project structure](#project-structure)

---

## The problem

After a brain injury, or with an intellectual disability or early dementia, a familiar routine can fall apart halfway through. A step gets forgotten, or the person loses their place and has to start again. Paper checklists show everything at once and cannot speak. Generic to-do apps are dense, assume reading, and punish mistakes.

Support workers know exactly how each person does each task in their own kitchen. But they spend a long time making picture guides, and once the guide is handed over they cannot see where it fails.

StepWise focuses on that gap:

- **For the person:** one step per screen, a big photo, a voice, a clear sense of progress, nothing that can break, and praise at the end.
- **For the support worker:** a guide built in minutes from phone photos and voice notes, a schedule with reminders, and evidence of which step to fix.
- **For both:** it works with no internet, and the data stays on the device.

## Personas

| | Maya, 34: the activity user | Sam, 41: the support worker |
|---|---|---|
| Context | Memory and executive-function challenges after a brain injury. Tablet on the kitchen counter, sometimes used one-handed. | Supports 6 clients, often between visits, on a laptop or phone. |
| Needs | Short sentences. One thing at a time, big pictures, spoken steps. No pressure, no way to break anything, clear progress, praise. | Build an activity in **under 5 minutes** from photos and voice. Reorder by drag-and-drop. Schedule reminders. See completion and where people got stuck. |
| Frustrations | Long lists, small buttons, timers that rush her, losing her place. | Laminated cards that go out of date. No feedback on what isn't working. |
| In StepWise | **Today** (user mode) | **Studio** (behind a PIN) |

## User stories and acceptance criteria

These are also shown in the app at **About** (`#/about`), generated from `src/features/about/stories.ts`.

| ID | Story | Acceptance criteria (Given / When / Then) | Where |
|---|---|---|---|
| US-1 | As a person with memory challenges, I want to see **one step at a time**, so that I am never overwhelmed by a long list. | **Given** I start an activity, **when** the player opens, **then** I see one photo, one short title and one or two sentences, and nothing else to read. | Step player |
| US-2 | As someone who finds reading tiring, I want **each step read aloud**, so that I can listen instead of read. | **Given** auto-play is on, **when** a step appears, **then** my support worker's recording plays, or the device reads the words. **Given** any step, **when** I press "Hear it again", **then** it is read again and a `repeated` event is saved. | Step player |
| US-3 | As someone who sometimes loses my place, I want to **go back or repeat a step without starting over**, so that a mistake never costs me the whole activity. | **Given** I am on step 3, **when** I press Back, **then** step 2 shows and my progress is kept. **Given** I left during step 3, **when** I open the activity again, **then** I am asked "Continue from step 3?". | Player, resume |
| US-4 | As someone who forgets the time, I want **a reminder when an activity is due**, so that I do it at the right time without being nagged. | **Given** an activity at 9:15 with a 10-minute lead, **when** it is 9:05, **then** a banner offers Start now and "Remind me in 10 minutes". **Given** notifications are allowed, **then** one notification is shown per occurrence. | Today |
| US-5 | As someone who likes to know how far I am, I want **to see my progress**, so that I feel calm and in control. | **Given** I am on step 2 of 5, **then** I see "Step 2 of 5", a segmented bar and "1 completed, 4 remaining". Status always appears as icon plus text. | Player, Today |
| US-6 | As a support worker with six clients, I want **to build an activity from photos and voice notes in under 5 minutes**, so that each guide fits the person and their home. | **Given** the editor, **when** I add a step, **then** I can upload a photo or take one, write an instruction, and record, play and re-record a voice note. **Given** an instruction over 15 words, **then** I am warned and offered a split. Alt text is required and pre-filled. | Studio editor |
| US-7 | As a support worker, I want **to reorder steps by drag-and-drop and by keyboard**, so that I can fix the order fast with any input. | **Given** a list of steps, **when** I drag, or press Space and the arrow keys on the handle, or use Move up / Move down, **then** the order is saved and a screen reader hears "Moved … to position 2 of 5". | Studio editor |
| US-8 | As a support worker, I want **to schedule activities with repeat rules**, so that reminders match each client's week. | **Given** an activity, **when** I choose a start date, a time and Once / Daily / Weekdays / custom days, **then** it appears on the right days in the weekly calendar and in Today. | Studio schedule |
| US-9 | As a support worker, I want **completion history and the step where a client stopped or repeated most**, so that I can improve the hardest step. | **Given** two weeks of sessions, **when** I open Insights, **then** I see completion rate, time per step, the most repeated step, where people stopped and help presses. Every chart has a written summary and a data table. | Studio insights |
| US-10 | As someone whose internet is unreliable, I want **the app to work with no internet**, so that my routine never depends on Wi-Fi. | **Given** the app was opened once, **when** the device is offline, **then** Today, the player, Studio, photos and voice notes all still work. | Everywhere |

Each story is covered by at least one automated test (see [Test strategy](#test-strategy)).

## Screenshots

| | |
|---|---|
| ![Step 4 of 5, Wait for the toast, with a calm two-minute timer, segmented progress and three large buttons](docs/screenshots/player-timer.png) **Step player.** The photo fills more than half the screen. Back is always bottom-left and Done always bottom-right. The timer is silent unless the client opts in. | ![Step 5 with an amber safety note saying the toaster is hot](docs/screenshots/player-safety.png) **Safety notes** are amber, and always carry an icon and the words "Be careful". |
| ![You did it! with a check mark, and a Back to my day button](docs/screenshots/celebration.png) **Completion.** Gentle rings, no confetti, static when motion is reduced. | ![Dark theme step player in portrait on a tablet](docs/screenshots/player-dark-portrait.png) **Dark theme, portrait tablet.** Everything fits one screen with no scrolling. |
| ![Studio editor with step list, plain-language warning and live tablet preview](docs/screenshots/studio-editor.png) **Studio editor.** Sidebar, editor and a live preview that renders the real player in the client's theme and text size. The plain-language helper flags a 21-word instruction and offers a split. | ![Insights with completion bars, step-by-step times and a table](docs/screenshots/studio-insights.png) **Insights.** Step 5 "Take your keys" is where Maya most often stops. Every chart has text and a table. |
| ![Weekly schedule calendar and the add-to-schedule form](docs/screenshots/studio-schedule.png) **Schedule.** Repeat rules and a Monday-first weekly view. | ![Client settings in dark Studio theme with live preview](docs/screenshots/studio-settings-dark.png) **Per-client settings** (Studio in dark): text size, theme, speech rate, simple mode and reduce motion. |
| ![High-contrast Today at huge text on a phone](docs/screenshots/today-contrast-phone.png) **High contrast at XXL text on a phone.** Nothing scrolls sideways. | ![PIN pad for the Studio](docs/screenshots/pin.png) **Studio PIN.** Hashed with PBKDF2, with a lockout after 5 tries. |

Regenerate them with `SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts` (after `npm run build`).

## Architecture

```mermaid
flowchart LR
  subgraph UI["ui/ and features/ (React 19)"]
    Today["Today<br/>home and reminders"]
    Player["Step player<br/>StepScreen"]
    Studio["Studio<br/>editor, schedule, insights, settings"]
    Preview["Live preview<br/>(reuses StepScreen)"]
  end
  subgraph Services["services/ (pure TypeScript, unit tested)"]
    Sched["schedule.ts<br/>repeat rules, due reminders"]
    Ins["insights.ts<br/>completion, time per step, stops"]
    Plain["plainLanguage.ts<br/>15-word rule, split"]
    Pin["pin.ts<br/>PBKDF2"]
    Media["media.ts<br/>1600px compression"]
    Speech["speech.ts<br/>voice note or TTS"]
  end
  subgraph Data["data/"]
    Repo["Repository interface"]
    Dexie["DexieRepository"]
    IDB[("IndexedDB<br/>Blobs for photos and audio")]
  end
  SW["Service worker<br/>(Workbox precache)"]

  Today --> Repo
  Player --> Repo
  Studio --> Repo
  Studio --> Preview
  Preview --> Player
  UI --> Services
  Repo -.implemented by.-> Dexie --> IDB
  SW -. serves app shell offline .-> UI
```

- **The UI never imports Dexie.** Screens call the `Repository` interface (`src/data/repository.ts`). `useRepoQuery` re-runs a query when the repository announces a write. A SQLite implementation only has to implement the same interface and call its listeners. That is the seam a Qt or iOS port uses.
- **Business rules live in `services/`** as pure functions (schedules, insights, plain language, PIN hashing), so they are tested without a browser and port directly to C++ or Swift.
- **One step screen, two uses.** `StepScreen` is the player, and it is also the Studio live preview (scaled inside a tablet frame, `inert`, with the client's theme and text size). The preview cannot drift from what Maya sees.
- **Offline:** vite-plugin-pwa precaches every chunk, including the lazy-loaded Studio. Hash routing makes deep links work offline and on GitHub Pages.

## Data model

The full DDL, with foreign keys, CHECK constraints, indexes and five example insight queries, is in [`docs/schema.sql`](docs/schema.sql). It is validated in CI with `sqlite3`.

```mermaid
erDiagram
  workers ||--o{ clients : supports
  clients ||--o{ activities : has
  activities ||--o{ steps : "ordered by position"
  activities ||--o{ schedules : "repeats on"
  activities ||--o{ sessions : "run as"
  clients ||--o{ sessions : does
  sessions ||--o{ step_events : logs
  steps ||--o{ step_events : about
  media |o--o{ steps : "image / audio"
  media |o--o{ activities : cover

  workers {
    text id PK
    text name
    text pin_hash
    text pin_salt
    text created_at
  }
  clients {
    text id PK
    text worker_id FK
    text name
    json settings_json
    text created_at
  }
  activities {
    text id PK
    text client_id FK
    text title
    text cover_image_id FK
    text category
    int est_minutes
    text created_at
    text updated_at
  }
  steps {
    text id PK
    text activity_id FK
    int position
    text title
    text instruction
    text image_id FK
    text alt_text
    text audio_id FK
    int timer_seconds
    text safety_note
  }
  media {
    text id PK
    text type
    blob blob
    text mime
    text created_at
  }
  schedules {
    text id PK
    text activity_id FK
    text start_date
    text time
    json repeat_rule
    int reminder_minutes_before
    bool active
  }
  sessions {
    text id PK
    text activity_id FK
    text client_id FK
    text started_at
    text finished_at
    text status
    int current_position
  }
  step_events {
    text id PK
    text session_id FK
    text step_id FK
    text event_type
    text timestamp
  }
```

`event_type` is one of `viewed`, `completed`, `repeated`, `back`, `help`, `audio_played`. Example query (time per step):

```sql
SELECT st.position + 1 AS step_no, st.title,
       ROUND(AVG((julianday(c.timestamp) - julianday(v.timestamp)) * 86400)) AS avg_seconds
FROM steps st
JOIN step_events v ON v.step_id = st.id AND v.event_type = 'viewed'
JOIN step_events c ON c.step_id = st.id AND c.session_id = v.session_id AND c.event_type = 'completed'
WHERE st.activity_id = :activity_id
GROUP BY st.id ORDER BY st.position;
```

Changes from the original brief, such as moving `pin_hash` to a `workers` table, are recorded in [`docs/decisions.md`](docs/decisions.md).

## Accessibility decisions

Target: **WCAG 2.2 AA everywhere, AAA contrast for text in user mode.** Designed for cognitive accessibility first (COGA guidance), then motor, vision and hearing.

**Cognitive**
- One step per screen. Instructions are 1–2 sentences, with an in-editor helper that keeps them to 15 words or fewer and avoids long words.
- Controls never move: Back is always bottom-left, "Hear it again" in the centre, Done bottom-right. There is no hamburger menu and no hidden gestures.
- Nothing auto-advances. Timers never move you on. There is no alarm unless the client opts in. Leaving mid-way keeps your place, and "Continue from step 3?" offers to resume.
- Status is never colour alone: Done, In progress and Not started each pair an icon with words. Progress bar segments differ in shape (check, filled, dashed) as well as colour.
- Help is calm and honest: it names the support worker, says the place is saved, and logs the press.
- Simple mode hides Back for people who find two choices confusing.

**Vision**
- Atkinson Hyperlegible Next (bundled, works offline). 20px base in user mode, with L, XL and XXL sizes (20, 24, 28px). Step titles are 40px or more.
- Ink on paper is 15:1. The primary button (white on deep teal `#17625B`) is 7.2:1. Secondary text is 7.9:1.
- Three themes (light, dark, high contrast). High contrast uses pure black on white, 3px borders and a yellow-and-black focus halo.
- 3px focus rings with a halo, visible on every theme.
- Layouts use `em` and wrap, so they survive XXL text and 200% zoom without sideways scrolling (tested at 375px wide).

**Motor and switch access**
- Touch targets are at least 64px in user mode (the main buttons are 80px) and at least 44px in Studio.
- Every control is a real `<button>` in a fixed order, which suits single-switch scanning. Arrow keys move between steps.
- Reordering works by pointer drag, keyboard drag (Space, arrows, Space) and explicit Move up / Move down buttons.

**Screen readers and hearing**
- Semantic landmarks, one `h1` per screen, skip links, labelled form fields and required alt text.
- Step changes are announced in a polite live region ("Step 2 of 5: Put the bread in the toaster. …"), and reorders are announced too.
- Charts are `aria-hidden`. Each has a written summary and a real data table.
- Audio is never the only channel: every spoken step is also on screen.

**Motion:** 150–250ms transitions, all switched off by `prefers-reduced-motion` or by the client's own Reduce motion setting. Nothing flashes.

## Test strategy

| Layer | Tool | What it covers |
|---|---|---|
| Unit | Vitest | Schedule rules and reminder windows (US-4, US-8). Insights maths: completion, time per step, most repeated, stops (US-9). Plain-language rules (US-6). PIN hashing. |
| Data | Vitest + fake-indexeddb | Repository: seed counts, reorder, delete and undo restore, sessions and resume (US-3), change notifications, export/import round trip and rejection of unsafe files. |
| Component | React Testing Library + axe-core | `StepScreen` (US-1, US-3, US-5: labels, button order, simple mode, timers), drag handles and move buttons (US-7), plain-language helper, Today statuses. Each runs axe. |
| End to end | Playwright (Chrome) | **Journey:** Sam creates an activity with a photo and 2 steps, reorders it, schedules it, sees the reminder in Today, Maya completes it (Back, keyboard, celebration), and Sam sees it in History. **Offline:** reload with the network off and play an activity (US-10). |
| Accessibility | @axe-core/playwright | WCAG 2.0/2.1/2.2 A and AA rules, including colour contrast, on Today, player, help, PIN, editor, schedule, insights, settings and About, in **light, dark and high contrast**. |
| Manual | Browser at 375, 768 and 1024–1440px | Visual review in all themes and text sizes. Plus [`docs/usability-test-plan.md`](docs/usability-test-plan.md): 5 tasks each for support workers and users, with success metrics. |

```bash
npm run lint && npm run typecheck && npm test && npm run build && npm run e2e
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests, build, SQL schema validation, and Playwright with axe, then deploys to GitHub Pages.

## Native ports: Qt 6 / C++ and Swift / SwiftUI

StepWise is built so its architecture maps one-to-one onto a native desktop or iOS app. The `Repository` interface, the pure `services/`, and `docs/schema.sql` are the contract.

| StepWise web | Qt 6 / C++ / SQLite (desktop, kiosk, embedded Linux) | Swift / SwiftUI (iPad, iPhone) |
|---|---|---|
| `data/types.ts` domain model | Plain C++ structs (`struct Step { QString id; int position; … }`) registered with `Q_GADGET` for QML | `struct Step: Identifiable, Codable` value types |
| `data/repository.ts` interface | Abstract class `IRepository` with pure virtual methods | `protocol Repository` (async throws) |
| `DexieRepository` + IndexedDB | `SqliteRepository` using `QSqlDatabase("QSQLITE")`, `QSqlQuery` with bound parameters, `docs/schema.sql` as migration 1 | `SQLiteRepository` via GRDB or SwiftData, same schema |
| `repo.subscribe()` change listeners | `QObject` signal `dataChanged()`; `QAbstractListModel` subclasses (`StepListModel`) emit `dataChanged` / `rowsMoved` | `@Observable` store or Combine `PassthroughSubject`, which SwiftUI re-renders from |
| Media as Blobs | `BLOB` column, or files under `QStandardPaths::AppDataLocation` with a path in `media` | `Data` in SQLite, or files in Application Support |
| `services/schedule.ts`, `insights.ts`, `plainLanguage.ts` | Same algorithms in C++ (`QDate`, `QTime`), unit tested with **Qt Test** | Same algorithms in Swift (`Calendar`, `DateComponents`), tested with **XCTest** |
| `services/pin.ts` (PBKDF2) | `QPasswordDigestor::deriveKeyPbkdf2(QCryptographicHash::Sha256, …)` | CommonCrypto `CCKeyDerivationPBKDF`, or CryptoKit |
| `StepScreen` (player) | QML `StepScreen.qml`: `Image`, `Text`, `Button` in a `GridLayout`; `Accessible.name` on every control | `StepView: View` with `Image`, `Text`, `Button`; `.accessibilityLabel`, Dynamic Type |
| `ProgressStones` | QML `Repeater` of `Rectangle`s with check `Image` | `HStack` of `Capsule()`s with SF Symbol `checkmark` |
| `TimerPanel` | `QTimer` + `Shape`/`PathArc` ring | `TimelineView` + `Circle().trim()` |
| Web Speech / voice note | `QTextToSpeech` (Qt Speech); `QMediaPlayer` + `QAudioOutput` | `AVSpeechSynthesizer`; `AVAudioPlayer` |
| MediaRecorder voice notes | `QMediaRecorder` + `QMediaCaptureSession` | `AVAudioRecorder` |
| Photo upload / camera (`capture`) | `QFileDialog`, `QCamera` + `QImageCapture`; scale with `QImage::scaled(1600, …, Qt::KeepAspectRatio)` | `PhotosPicker`, `UIImagePickerController(.camera)`; resize with `UIGraphicsImageRenderer` |
| @dnd-kit sortable list + Move up/down | `ListView` with `DragHandler` / `DropArea`, `model.move()`; keyboard via `Keys.onUpPressed` | `List` with `.onMove` and `EditButton`; `.accessibilityAction(named: "Move up")` |
| aria-live announcements | `Accessible.announce()` (Qt 6.8+) | `AccessibilityNotification.Announcement(...).post()` |
| Notifications and reminders | `QSystemTrayIcon::showMessage`, `QTimer` scheduler | `UNUserNotificationCenter` with `UNCalendarNotificationTrigger` (repeats natively) |
| Recharts insights | Qt Graphs `BarSeries` + a `TableView` summary | Swift Charts `BarMark` with `.accessibilityLabel`, plus a `Table` |
| Themes and text sizes (CSS tokens) | A QML `Theme` singleton with `readonly property color ink`, `font.pixelSize` scaled per client | `Color` assets for light/dark/high contrast; `.dynamicTypeSize(...)` per client |
| Service worker offline | Not needed: native and fully local | Not needed: native and fully local |
| Vitest / Playwright / axe | Qt Test, Squish or QML TestCase for UI | XCTest, XCUITest, Xcode Accessibility Inspector audits |

A natural next step is a small **ASP.NET Core** API on Amazon Web Services that syncs activities from Sam's device to Maya's tablet. The repository seam means neither UI would change.

## Running, building, deploying

Requires Node 20.15 or newer.

```bash
npm install
```

```bash
npm run dev
```

The app opens at http://localhost:5180. The demo data seeds on first launch, and Studio → Settings → **Reset demo data** restores it before an interview.

```bash
npm run build && npm run preview
```

`npm run preview` serves the production build with the service worker at http://localhost:5181.

```bash
npx playwright install chromium
```

Only needed once on a machine without Google Chrome (CI uses Playwright's Chromium).

**GitHub Pages.** The workflow builds with `BASE_PATH=/<repo-name>/`. To turn on deployment:
1. In the repository settings, set Pages, Source, to **GitHub Actions**.
2. Add a repository variable `PAGES_ENABLED=true`.

Pages is static and never sleeps, so the link works when an interviewer opens it.

## Project structure

```
src/
  data/           types, Repository interface, DexieRepository, hooks, seed (+ original SVG illustrations)
  services/       pure logic: schedule, insights, plainLanguage, pin, media, speech, notifications, export/import
  ui/             design tokens and themes (CSS), BrandMark, StatusBadge, Dialog, Toasts, controls
  features/
    today/        Today home, reminders
    player/       StepPlayer, StepScreen, ProgressStones, TimerPanel, HelpDialog, Celebration
    studio/       PIN gate, layout, activity editor, step list (dnd), recorder, photo picker, schedule, insights, settings
    about/        user stories page
e2e/              Playwright: journey, offline, axe in three themes, screenshots
docs/             schema.sql, decisions.md, usability-test-plan.md, sprints/, screenshots/
```

StepWise is an original product and is not affiliated with any organization.
