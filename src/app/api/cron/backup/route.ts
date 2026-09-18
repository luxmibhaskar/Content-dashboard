import { NextResponse } from "next/server";
import { runBackupSyncBrands, runBackupSyncAllBrands } from "@/lib/backup";
import { getBackupEnabled } from "@/lib/backup-settings";
import { isBrand } from "@/lib/brand";

// One brand's sync (18 Sheets tabs + full Drive archive) is well past
// Vercel's default function limit and, on Hobby, close to the 60s hard
// ceiling on its own, which is why vercel.json schedules this once per
// brand (?brand=...) rather than doing both in one invocation. 60 is the
// Hobby ceiling; raise to 300 if this project moves to Pro.
export const maxDuration = 60;

// Hit nightly by Vercel Cron (see vercel.json) with ?brand=<brand>, once
// per brand on staggered schedules. Vercel sends this same bearer token
// automatically once CRON_SECRET is set in the project's env vars.
// A missing/invalid brand param falls back to all brands in sequence,
// for a manual curl; on Hobby that form will time out, it exists only so
// the endpoint still does the obvious thing when hit by hand.
//
// The nightly YouTube subscriber refresh used to ride on this same
// invocation. It's now its own route (/api/cron/youtube-refresh, its own
// vercel.json entry) so pausing backup below can never silently stop
// YouTube tracking too.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  // Read live on every call, no caching: a toggle from the dashboard
  // takes effect on the very next nightly run, no redeploy.
  if (!(await getBackupEnabled())) {
    return NextResponse.json({ skipped: true, reason: "backup paused" });
  }

  const brandParam = new URL(request.url).searchParams.get("brand");
  const brand = isBrand(brandParam) ? brandParam : null;

  const results = brand
    ? await runBackupSyncBrands([brand])
    : await runBackupSyncAllBrands();
  return NextResponse.json({ results });
}
