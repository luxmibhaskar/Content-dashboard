"use server";

import { revalidatePath } from "next/cache";
import { runBackupSyncBrands } from "@/lib/backup";
import { getBackupEnabled, setBackupEnabled } from "@/lib/backup-settings";
import { type Brand } from "@/lib/brand";

// One brand per call: a single brand's full sync (Drive archive + 18
// Sheets tabs) already runs close to the Hobby 60s function ceiling this
// action inherits from its page, so the "Sync now" button fires one of
// these per brand rather than both at once (see runBackupSyncBrands).
//
// The button itself is disabled in the UI while paused (BackupStatus),
// this check is a safety net for a page that hasn't re-rendered since a
// toggle - either way, a paused sync never touches the Drive/Sheets
// APIs.
export async function syncBackupNow(brand: Brand) {
  if (!(await getBackupEnabled())) {
    return { skipped: true as const };
  }
  await runBackupSyncBrands([brand]);
  revalidatePath("/");
  return { skipped: false as const };
}

// Backs the dashboard's backup on/off toggle (BackupToggle). Read live,
// no caching, by both this action's own check above and the nightly
// cron route, so flipping this takes effect immediately, no redeploy.
export async function setBackupEnabledAction(next: boolean) {
  await setBackupEnabled(next);
  revalidatePath("/");
}
