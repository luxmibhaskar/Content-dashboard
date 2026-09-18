import { NextResponse } from "next/server";
import { refreshYouTubeSnapshotsAllBrands } from "@/lib/youtube-sync";

// Split out of /api/cron/backup (GROUP J's refresh used to ride on that
// invocation) so pausing/resuming backup via the app_settings toggle
// never affects this: YouTube subscriber tracking is a different
// feature and keeps its own schedule regardless of backup's state.
export const maxDuration = 60;

// Hit nightly by Vercel Cron (see vercel.json). Same CRON_SECRET as
// /api/cron/backup secures this too - one shared secret, two independent
// endpoints.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const youtube = await refreshYouTubeSnapshotsAllBrands();
    return NextResponse.json({ youtube });
  } catch (err) {
    return NextResponse.json(
      { youtube: { error: err instanceof Error ? err.message : String(err) } },
      { status: 500 },
    );
  }
}
