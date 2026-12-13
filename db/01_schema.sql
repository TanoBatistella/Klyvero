DROP TABLE IF EXISTS task_activity, checklist_items, sessions, comments, task_assignees, tasks, board_columns, project_members, projects, users CASCADE;
DROP TYPE IF EXISTS task_priority;

CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');

CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  username    VARCHAR(40)  NOT NULL UNIQUE,
  email       VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT       NOT NULL,
  is_admin    BOOLEAN      NOT NULL DEFAULT false,
  role        VARCHAR(80)  NOT NULL DEFAULT 'Miembro',
  color       VARCHAR(9)   NOT NULL DEFAULT '#5b7fa6',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(140) NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  color       VARCHAR(9)   NOT NULL DEFAULT '#4a6b8a',
  is_public   BOOLEAN      NOT NULL DEFAULT true,
  owner_id    INT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE project_members (
  project_id  INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     INT NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE board_columns (
  id          SERIAL PRIMARY KEY,
  project_id  INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        VARCHAR(80) NOT NULL,
  position    INT NOT NULL DEFAULT 0,
  is_done     BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE tasks (
  id          SERIAL PRIMARY KEY,
  project_id  INT NOT NULL REFERENCES projects(id)      ON DELETE CASCADE,
  column_id   INT NOT NULL REFERENCES board_columns(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  priority    task_priority NOT NULL DEFAULT 'medium',
  due_date    DATE,
  tags        TEXT[]       NOT NULL DEFAULT '{}',
  position    INT          NOT NULL DEFAULT 0,
  created_by  INT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE task_assignees (
  task_id     INT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, user_id)
);

CREATE TABLE comments (
  id          SERIAL PRIMARY KEY,
  task_id     INT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     INT REFERENCES users(id) ON DELETE SET NULL,
  body        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash  CHAR(64) PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE checklist_items (
  id          SERIAL PRIMARY KEY,
  task_id     INT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  text        VARCHAR(300) NOT NULL,
  done        BOOLEAN NOT NULL DEFAULT false,
  position    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE task_activity (
  id          SERIAL PRIMARY KEY,
  task_id     INT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     INT REFERENCES users(id) ON DELETE SET NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_checklist_task ON checklist_items(task_id, position);
CREATE INDEX idx_activity_task  ON task_activity(task_id, created_at);
CREATE INDEX idx_sessions_user  ON sessions(user_id);
CREATE INDEX idx_tasks_column   ON tasks(column_id, position);
CREATE INDEX idx_tasks_project  ON tasks(project_id);
CREATE INDEX idx_tasks_due      ON tasks(due_date);
CREATE INDEX idx_comments_task  ON comments(task_id, created_at);
