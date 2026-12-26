create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null,
  name          text not null,
  password_hash text not null,
  timezone      text not null default 'UTC',
  created_at    timestamptz not null default now()
);
create unique index if not exists users_email_key on users (lower(email));
-- A guest is a user without an email. Signing up fills in the same row, so all progress stays.
alter table users alter column email drop not null, alter column name drop not null, alter column password_hash drop not null;
-- One of the ids in server/content/roles.js, or null.
alter table users add column if not exists goal text;

create table if not exists sessions (
  token_hash text primary key,
  user_id    uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists tracks (
  id         text primary key,
  name       text not null,
  field      text not null,
  blurb      text not null,
  start_note text not null,
  position   int  not null,
  resources  jsonb not null default '[]'
);

create table if not exists questions (
  id       text primary key,
  track_id text not null references tracks(id),
  level    text not null check (level in ('easy','medium','hard')),
  day      int,            -- null = retired from the daily plan, kept for history
  slot     int,
  title    text not null,
  body     jsonb not null
);
-- Practice made for the days after the written lessons. See server/content/practice.
alter table questions add column if not exists generated boolean not null default false;
create index if not exists questions_day_idx on questions (track_id, day, slot);

-- current_day only moves when a set is finished, never because time passed.
create table if not exists enrollments (
  user_id       uuid not null references users(id) on delete cascade,
  track_id      text not null references tracks(id),
  active        boolean not null default true,
  current_day   int not null default 1,
  last_done_on  date,
  joined_at     timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table if not exists answers (
  user_id     uuid not null references users(id) on delete cascade,
  question_id text not null references questions(id),
  correct     boolean not null,      -- first attempt
  last_correct boolean not null,     -- latest attempt, used by Revise
  saved       boolean not null default false,
  answered_on date not null,
  reviewed_on date not null,
  primary key (user_id, question_id)
);

-- One row per date on which the learner finished a set.
create table if not exists active_days (
  user_id uuid not null references users(id) on delete cascade,
  day     date not null,
  primary key (user_id, day)
);

-- One-time links for choosing a new password. Only a hash of the link is kept.
create table if not exists password_resets (
  token_hash text primary key,
  user_id    uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists password_resets_user_idx on password_resets (user_id);

-- Mistakes that learners point out. Read them with: npm run reports
create table if not exists reports (
  id          bigint generated always as identity primary key,
  question_id text not null references questions(id),
  user_id     uuid references users(id) on delete set null,
  note        text not null,
  created_at  timestamptz not null default now()
);
