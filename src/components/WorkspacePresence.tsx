"use client";

import { useEffect } from "react";

export function WorkspacePresence() {
  useEffect(() => {
    function recordVisit() {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/presence", {
        method: "POST",
        headers: { "X-Workspace-Visit": "1" },
      }).catch(() => {
        // A missed heartbeat is retried on the next interval.
      });
    }

    recordVisit();
    const interval = window.setInterval(recordVisit, 120_000);
    document.addEventListener("visibilitychange", recordVisit);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", recordVisit);
    };
  }, []);

  return null;
}
