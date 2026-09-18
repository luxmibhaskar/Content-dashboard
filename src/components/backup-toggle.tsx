"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setBackupEnabledAction } from "@/app/actions/backup";
import { cn } from "@/lib/utils";

export function BackupToggle({ enabled }: { enabled: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex items-center justify-between gap-3">
      <p className={cn("text-sm font-medium", enabled ? "text-muted-foreground" : "text-destructive")}>
        Backup is currently {enabled ? "on" : "paused"}.
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={() => startTransition(() => setBackupEnabledAction(!enabled))}
      >
        {isPending ? "..." : enabled ? "Turn off" : "Turn on"}
      </Button>
    </div>
  );
}
