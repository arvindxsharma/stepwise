-- StepWise relational schema (SQLite dialect; also valid PostgreSQL with minor type changes).
-- The web app stores the same tables in IndexedDB through src/data/repository.ts.
-- A Qt/C++ or Swift port runs this file as its first migration and implements the same Repository contract.

PRAGMA foreign_keys = ON;

-- A support worker. The 4-digit Studio PIN is never stored: only a PBKDF2-SHA-256 hash and its salt.
CREATE TABLE workers (
  id          TEXT PRIMARY KEY,                 -- UUID
  name        TEXT NOT NULL,
  pin_hash    TEXT NOT NULL CHECK (length(pin_hash) = 64),
  pin_salt    TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- A person who uses activities. Accessibility settings live with the person, not the device.
CREATE TABLE clients (
  id            TEXT PRIMARY KEY,
  worker_id     TEXT NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
  name          TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  settings_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(settings_json)),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_clients_worker ON clients(worker_id);

-- Photos and voice notes. Rows are immutable, so duplicated activities can share them.
CREATE TABLE media (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL CHECK (type IN ('image', 'audio')),
  blob        BLOB NOT NULL,
  mime        TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE activities (
  id              TEXT PRIMARY KEY,
  client_id       TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  title           TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 60),
  cover_image_id  TEXT REFERENCES media(id) ON DELETE SET NULL,
  category        TEXT NOT NULL CHECK (category IN ('Kitchen', 'Getting out', 'Home', 'Self-care', 'Other')),
  est_minutes     INTEGER NOT NULL CHECK (est_minutes BETWEEN 1 AND 240),
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE INDEX idx_activities_client ON activities(client_id);

CREATE TABLE steps (
  id             TEXT PRIMARY KEY,
  activity_id    TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  position       INTEGER NOT NULL,
  title          TEXT NOT NULL,
  instruction    TEXT NOT NULL DEFAULT '',
  image_id       TEXT REFERENCES media(id) ON DELETE SET NULL,
  alt_text       TEXT NOT NULL,                  -- required: read by screen readers
  audio_id       TEXT REFERENCES media(id) ON DELETE SET NULL,
  timer_seconds  INTEGER CHECK (timer_seconds IS NULL OR timer_seconds BETWEEN 5 AND 3600),
  safety_note    TEXT,
  -- One step per position. Reorders use the two-pass update in query 5 below.
  UNIQUE (activity_id, position)
);
-- (The UNIQUE constraint above already gives the (activity_id, position) index used to list steps in order.)

-- repeat_rule is JSON: {"kind":"once"|"daily"|"weekdays"} or {"kind":"custom","days":[0..6]} (0 = Sunday).
CREATE TABLE schedules (
  id                       TEXT PRIMARY KEY,
  activity_id              TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  start_date               TEXT NOT NULL,      -- local date YYYY-MM-DD
  time                     TEXT NOT NULL CHECK (time GLOB '[0-2][0-9]:[0-5][0-9]'),
  repeat_rule              TEXT NOT NULL CHECK (json_valid(repeat_rule)),
  reminder_minutes_before  INTEGER NOT NULL DEFAULT 10 CHECK (reminder_minutes_before BETWEEN 0 AND 120),
  active                   INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);
CREATE INDEX idx_schedules_activity ON schedules(activity_id);
CREATE INDEX idx_schedules_active ON schedules(active) WHERE active = 1;

-- One run through an activity. current_position powers "Continue from step 3?".
CREATE TABLE sessions (
  id                TEXT PRIMARY KEY,
  activity_id       TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  client_id         TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  started_at        TEXT NOT NULL,
  finished_at       TEXT,
  status            TEXT NOT NULL CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  current_position  INTEGER NOT NULL DEFAULT 0,
  CHECK (status = 'in_progress' OR finished_at IS NOT NULL OR status = 'abandoned')
);
CREATE INDEX idx_sessions_client_status ON sessions(client_id, status);
CREATE INDEX idx_sessions_activity_started ON sessions(activity_id, started_at);

CREATE TABLE step_events (
  id          TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  step_id     TEXT NOT NULL REFERENCES steps(id) ON DELETE CASCADE,
  event_type  TEXT NOT NULL CHECK (event_type IN ('viewed', 'completed', 'repeated', 'back', 'help', 'audio_played')),
  timestamp   TEXT NOT NULL
);
CREATE INDEX idx_events_session ON step_events(session_id, timestamp);
CREATE INDEX idx_events_step_type ON step_events(step_id, event_type);

-- Key/value app state (which client this device shows, reminder snoozes).
CREATE TABLE meta (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL CHECK (json_valid(value))
);

-- ---------------------------------------------------------------------------
-- Example insight queries (the same numbers the Insights screen shows)
-- ---------------------------------------------------------------------------

-- 1. Completion rate per activity for one client, over the last 14 days.
SELECT a.title,
       COUNT(s.id)                                              AS started,
       SUM(s.status = 'completed')                              AS finished,
       ROUND(100.0 * SUM(s.status = 'completed') / COUNT(s.id)) AS finished_pct
FROM activities a
JOIN sessions s ON s.activity_id = a.id
WHERE a.client_id = :client_id
  AND s.status <> 'in_progress'
  AND s.started_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-14 days')
GROUP BY a.id
ORDER BY finished_pct ASC;

-- 2. Average seconds per step: time from a step being viewed to it being completed, within a session.
SELECT st.position + 1 AS step_no,
       st.title,
       ROUND(AVG((julianday(c.timestamp) - julianday(v.timestamp)) * 86400)) AS avg_seconds
FROM steps st
JOIN step_events v ON v.step_id = st.id AND v.event_type = 'viewed'
JOIN step_events c ON c.step_id = st.id AND c.session_id = v.session_id AND c.event_type = 'completed'
WHERE st.activity_id = :activity_id
GROUP BY st.id
ORDER BY st.position;

-- 3. The step repeated most, and the step where people most often stopped.
SELECT st.title, COUNT(*) AS repeats
FROM step_events e JOIN steps st ON st.id = e.step_id
WHERE st.activity_id = :activity_id AND e.event_type = 'repeated'
GROUP BY st.id ORDER BY repeats DESC LIMIT 1;

SELECT st.title, COUNT(*) AS stops
FROM sessions s
JOIN steps st ON st.activity_id = s.activity_id AND st.position = s.current_position
WHERE s.activity_id = :activity_id AND s.status = 'abandoned'
GROUP BY st.id ORDER BY stops DESC LIMIT 1;

-- 4. Help presses per step, so a support worker sees where a client asked for help.
SELECT a.title AS activity, st.position + 1 AS step_no, st.title AS step, COUNT(*) AS help_presses
FROM step_events e
JOIN steps st ON st.id = e.step_id
JOIN activities a ON a.id = st.activity_id
WHERE e.event_type = 'help' AND a.client_id = :client_id
GROUP BY st.id
ORDER BY help_presses DESC;

-- 5. Reorder steps atomically to positions 0..n-1. Pass 1 moves every step out of the way
--    (negative positions) so pass 2 never collides with the UNIQUE (activity_id, position) constraint.
-- BEGIN;
--   UPDATE steps SET position = -1 - position WHERE activity_id = :activity_id;
--   UPDATE steps SET position = 0 WHERE id = :id_a;
--   UPDATE steps SET position = 1 WHERE id = :id_b;
-- COMMIT;
