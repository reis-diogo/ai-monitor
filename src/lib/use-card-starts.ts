"use client";

import { useEffect, useState } from "react";

export function useCardStarts(refreshKey = 0): Record<string, string> {
  const [starts, setStarts] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/clickup/started");
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.started && typeof data.started === "object") setStarts(data.started);
      } catch {}
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return starts;
}
