-- Backup pause/resume control, read live by /api/cron/backup and the
-- "Sync now" action on every call (no caching), so toggling the
-- dashboard button takes effect on the very next invocation of either,
-- no redeploy. Replaces an earlier env-var-based BACKUP_ENABLED_DEFAULT
-- design, rejected because Vercel env var changes need a redeploy to
-- take effect - that env var now only serves as a fallback default if
-- this row is ever unexpectedly missing (see getBackupEnabled,
-- src/lib/backup-settings.ts).
--
-- Single settings row rather than a generic key/value table: this app
-- has exactly one toggle to store today, add columns here later if more
-- turn up rather than reaching for a KV shape upfront. Not brand-scoped
-- (no `brand` column), same reasoning as service_alternative_checks:
-- one Drive/Sheets OAuth grant and one cron pipeline back both brands
-- at once, so one flag pauses/resumes both together, not per-brand.
create table app_settings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Defaults to false (paused): the Drive OAuth grant is dead right now
  -- (invalid_grant, confirmed 2026-09-18), this row ships already
  -- reflecting that instead of requiring a second manual toggle
  -- immediately after this migration runs.
  backup_enabled boolean not null default false
);

create trigger trg_app_settings_updated_at
  before update on app_settings
  for each row execute function set_updated_at();

-- Singleton by convention (the app always reads/updates whichever row
-- it finds first, never inserts a second), seeded here so the row
-- always exists rather than the app having to lazily create it.
insert into app_settings (backup_enabled) values (false);

alter table app_settings enable row level security;
create policy "Authenticated access only" on app_settings
  for all to authenticated using (true) with check (true);
