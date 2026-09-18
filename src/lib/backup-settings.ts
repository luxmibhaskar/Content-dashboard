import { createClient } from "@supabase/supabase-js";

// The live on/off control for backup (Sheets + Drive + archive),
// backing the dashboard's toggle button. Always the service-role
// client, not the session-bound one: this is read from /api/cron/backup,
// which has no user session, as well as from the "Sync now" action and
// the toggle button itself, so one client works everywhere it's called.
function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

// Fails closed: if app_settings' row is ever unexpectedly missing or the
// read errors, this falls back to BACKUP_ENABLED_DEFAULT (default
// false/paused if that's unset too) rather than silently resuming a
// backup pipeline whose state we couldn't actually confirm - a stale
// Drive OAuth grant failing repeatedly is a worse outcome than a sync
// that stays paused one extra night.
export async function getBackupEnabled(): Promise<boolean> {
  const supabase = admin();
  const { data, error } = await supabase.from("app_settings").select("backup_enabled").limit(1).maybeSingle();
  if (error || !data) {
    return process.env.BACKUP_ENABLED_DEFAULT === "true";
  }
  return data.backup_enabled;
}

export async function setBackupEnabled(next: boolean): Promise<void> {
  const supabase = admin();
  const { data: existing } = await supabase.from("app_settings").select("id").limit(1).maybeSingle();
  if (existing) {
    await supabase.from("app_settings").update({ backup_enabled: next }).eq("id", existing.id);
  } else {
    await supabase.from("app_settings").insert({ backup_enabled: next });
  }
}
