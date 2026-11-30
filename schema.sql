-- 메롱 그린마일리지 DB 스키마 (Cloudflare D1)
CREATE TABLE IF NOT EXISTS users (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  role         TEXT NOT NULL CHECK (role IN ('admin','teacher','student')),
  login_id     TEXT NOT NULL UNIQUE,          -- 학생: 학번, 교사/관리자: 아이디
  name         TEXT NOT NULL,
  grade        INTEGER,
  class_no     INTEGER,
  number       INTEGER,
  pw_hash      TEXT NOT NULL,
  pw_salt      TEXT NOT NULL,
  pw_algo      TEXT NOT NULL DEFAULT 'pbkdf2-100000',
  must_change  INTEGER NOT NULL DEFAULT 1,    -- 1이면 첫 로그인 시 비밀번호 변경 강제
  active       INTEGER NOT NULL DEFAULT 1,
  fail_count   INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_role_name ON users (role, name);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS categories (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  type   TEXT NOT NULL CHECK (type IN ('reward','penalty')),  -- 상점/벌점
  name   TEXT NOT NULL,
  points INTEGER NOT NULL,                                    -- 기본 점수(양수)
  sort   INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS records (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id    INTEGER NOT NULL REFERENCES users(id),
  giver_id      INTEGER NOT NULL REFERENCES users(id),
  category_id   INTEGER,
  category_name TEXT NOT NULL,
  points        INTEGER NOT NULL,             -- 상점 +, 벌점 -
  memo          TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL,
  deleted       INTEGER NOT NULL DEFAULT 0,
  deleted_by    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_records_student ON records (student_id, deleted);
CREATE INDEX IF NOT EXISTS idx_records_created ON records (created_at);
