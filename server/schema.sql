/*
    schema.sql

    Purpose:
    Creates FrameForge's database tables.

    Responsibilities:
    - Define one table for each kind of data, plus join tables for lists.
    - Link the tables with foreign keys that tidy up automatically on delete.
    - Reject values the app would never save, using CHECK constraints.

    Note:
    Running this file DELETES every FrameForge table and all of its data,
    then creates empty tables. Use "npm run db:reset" to run it.
*/

-- removes the old tables (and their data), so the tables can be created from scratch
DROP TABLE IF EXISTS
    notifications, activities, comments, asset_tasks, asset_versions, assets,
    task_dependencies, tasks, stages, files, project_members, projects, email_tokens, sessions,
    users
CASCADE;

-- USERS: one row per account; the password is only ever stored as a hash
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL CHECK (name <> ''),
    email         TEXT NOT NULL UNIQUE CHECK (email = LOWER(email)),
    password_hash TEXT NOT NULL,
    -- when the owner proved the email is theirs by clicking the emailed link (NULL until then)
    email_verified_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SESSIONS: one row per signed-in browser; the browser's cookie holds the token,
-- and this table only holds a hash of it
CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- EMAIL TOKENS: the secret part of each link FrameForge emails, to verify an email address or
-- to reset a password; like sessions, only a hash of the token is kept. The email it was sent to
-- is kept too, so a link stops working if the account's email changes afterwards.
-- (used_at is filled in when the link is used, so each link works only once)
CREATE TABLE email_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose    TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
    email      TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROJECTS: everything else belongs to a project
-- (projects, stages, tasks, and assets have a revision: it goes up by 1 with each saved change,
-- so a change made from an out-of-date copy can be noticed and refused)
CREATE TABLE projects (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    revision    INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
    name        TEXT NOT NULL CHECK (name <> ''),
    description TEXT NOT NULL DEFAULT '',
    category    TEXT NOT NULL,
    status      TEXT NOT NULL
                CHECK (status IN ('Planning', 'Active', 'On Hold', 'Completed', 'Archived')),
    start_date  DATE NOT NULL,
    deadline    DATE NOT NULL
);

-- STAGES: a project's pipeline steps, in order
-- ("order" is a reserved word in SQL, so the column is called "position")
CREATE TABLE stages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    revision    INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
    project_id  UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    name        TEXT NOT NULL CHECK (name <> ''),
    description TEXT NOT NULL DEFAULT '',
    position    INTEGER NOT NULL CHECK (position >= 0)
);

-- TASKS: deleting a stage keeps its tasks, but removes them from the stage,
-- and deleting an account keeps its tasks, but leaves them unassigned
CREATE TABLE tasks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    revision    INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
    project_id  UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    stage_id    UUID REFERENCES stages (id) ON DELETE SET NULL,
    assignee_id UUID REFERENCES users (id) ON DELETE SET NULL,
    title       TEXT NOT NULL CHECK (title <> ''),
    description TEXT NOT NULL DEFAULT '',
    priority    TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
    status      TEXT NOT NULL CHECK (
                    status IN ('Not Started', 'In Progress', 'Under Review',
                               'Revision Required', 'Completed')
                ),
    start_date  DATE NOT NULL,
    due_date    DATE NOT NULL
);

-- TASK DEPENDENCIES: one row for each "this task waits on that task" link (Task.dependsOn)
CREATE TABLE task_dependencies (
    task_id       UUID NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
    depends_on_id UUID NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
    PRIMARY KEY (task_id, depends_on_id),
    CHECK (task_id <> depends_on_id)
);

-- FILES: information about each uploaded file (the file itself is kept in server/uploads,
-- named by its id); deleting the uploader's account keeps the file
CREATE TABLE files (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id  UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    uploaded_by UUID REFERENCES users (id) ON DELETE SET NULL,
    name        TEXT NOT NULL CHECK (name <> ''),
    type        TEXT NOT NULL,
    size        INTEGER NOT NULL CHECK (size > 0),
    hash        TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ASSETS: approved_version is empty until a version has been approved
CREATE TABLE assets (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    revision         INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
    project_id       UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    stage_id         UUID REFERENCES stages (id) ON DELETE SET NULL,
    name             TEXT NOT NULL CHECK (name <> ''),
    description      TEXT NOT NULL DEFAULT '',
    category         TEXT NOT NULL CHECK (
                         category IN ('3D Model', 'Texture', 'Animation', 'Audio', 'Concept Art',
                                      'Storyboard', 'Script', 'Reference', 'Documentation')
                     ),
    creator          TEXT NOT NULL,
    status           TEXT NOT NULL CHECK (
                         status IN ('Placeholder', 'In Production', 'Awaiting Review',
                                    'Approved', 'Archived')
                     ),
    approved_version INTEGER CHECK (approved_version >= 1),
    updated_at       DATE NOT NULL
);

-- ASSET VERSIONS: one row per version (Asset.versions); an asset can't have two version 2s
-- (file_id is the uploaded file, or empty when file_location is a typed path or link;
-- UNIQUE stops two versions from sharing one uploaded file)
CREATE TABLE asset_versions (
    asset_id      UUID NOT NULL REFERENCES assets (id) ON DELETE CASCADE,
    number        INTEGER NOT NULL CHECK (number >= 1),
    file_location TEXT NOT NULL,
    file_id       UUID UNIQUE REFERENCES files (id) ON DELETE SET NULL,
    note          TEXT NOT NULL DEFAULT '',
    created_at    DATE NOT NULL,
    PRIMARY KEY (asset_id, number)
);

-- ASSET TASKS: one row for each "this asset is used in that task" link (Asset.taskIds)
CREATE TABLE asset_tasks (
    asset_id UUID NOT NULL REFERENCES assets (id) ON DELETE CASCADE,
    task_id  UUID NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
    PRIMARY KEY (asset_id, task_id)
);

-- COMMENTS: each comment is on exactly one task OR one asset
-- (author_id is the account that wrote it; author keeps the name it was written under)
CREATE TABLE comments (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    task_id    UUID REFERENCES tasks (id) ON DELETE CASCADE,
    asset_id   UUID REFERENCES assets (id) ON DELETE CASCADE,
    author_id  UUID REFERENCES users (id) ON DELETE SET NULL,
    author     TEXT NOT NULL,
    text       TEXT NOT NULL CHECK (text <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK ((task_id IS NULL) <> (asset_id IS NULL))
);

-- ACTIVITIES: the activity history; entries outlive their task, stage, or asset
-- (and their author's account: deleting an account empties author_id but keeps the name)
CREATE TABLE activities (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id  UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    author_id   UUID REFERENCES users (id) ON DELETE SET NULL,
    author      TEXT NOT NULL,
    action      TEXT NOT NULL,
    target_name TEXT NOT NULL,
    detail      TEXT NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROJECT MEMBERS: who belongs to each project, and what their role lets them do
CREATE TABLE project_members (
    project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role       TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'contributor', 'viewer')),
    joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (project_id, user_id)
);

-- NOTIFICATIONS: messages for one person about a task or an asset that concerns them
-- (due_date is only filled in for deadline reminders: UNIQUE stops a task's reminder
-- for the same due date from being created twice, and rows without one never clash)
CREATE TABLE notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    task_id    UUID REFERENCES tasks (id) ON DELETE CASCADE,
    asset_id   UUID REFERENCES assets (id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (
                   kind IN ('assigned', 'task_updated', 'comment', 'version_added', 'deadline')
               ),
    message    TEXT NOT NULL,
    due_date   DATE,
    read_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, task_id, due_date),
    -- a notification is about exactly one thing: a task or an asset
    CHECK ((task_id IS NULL) <> (asset_id IS NULL))
);

-- INDEXES: let the database find a project's rows without reading every row
CREATE INDEX ON email_tokens (user_id, purpose);
CREATE INDEX ON stages (project_id);
CREATE INDEX ON tasks (project_id);
CREATE INDEX ON assets (project_id);
CREATE INDEX ON activities (project_id, created_at DESC);
CREATE INDEX ON sessions (user_id);
CREATE INDEX ON project_members (user_id);
CREATE INDEX ON notifications (user_id, created_at DESC);

-- finds a project's files with the same contents (the same hash), to spot duplicate uploads
CREATE INDEX ON files (project_id, hash);

-- allows only one owner per project: a unique index over just the rows WHERE role = 'owner'
CREATE UNIQUE INDEX ON project_members (project_id) WHERE role = 'owner';