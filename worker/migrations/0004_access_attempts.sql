-- Tracks failed guesses at the Cayo Coco access page so a short code cannot be guessed without limit.
CREATE TABLE IF NOT EXISTS access_attempts (
  attempt_key TEXT PRIMARY KEY,
  failures INTEGER NOT NULL,
  window_started_at INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL DEFAULT 0
);
