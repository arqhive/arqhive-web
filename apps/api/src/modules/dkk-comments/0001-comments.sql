CREATE TABLE IF NOT EXISTS dkk_comments (
  id TEXT PRIMARY KEY,
  game_slug TEXT NOT NULL,
  parent_id TEXT REFERENCES dkk_comments(id),
  nickname TEXT NOT NULL,
  body TEXT NOT NULL,
  operator INTEGER NOT NULL CHECK (operator IN (0, 1)),
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS dkk_comments_thread ON dkk_comments (game_slug, parent_id, id DESC);

CREATE TABLE IF NOT EXISTS dkk_comment_cooldowns (
  ip_key TEXT PRIMARY KEY,
  next_allowed_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS dkk_comment_cooldowns_expiry ON dkk_comment_cooldowns (next_allowed_at);
