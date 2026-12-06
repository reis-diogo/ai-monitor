"use client";

import { useEffect, useState } from "react";
import { AtividadeChart } from "@/components/monitor/AtividadeChart";
import type { PersonSummary } from "@/lib/productivity-store";

export function ProdutividadeGrafico({
  project,
  refreshKey,
}: {
  project: string | null;
  refreshKey: number;
}) {
  const [people, setPeople] = useState<PersonSummary[] | null>(null);
  const [allowed, setAllowed] = useState(true);
  const [days, setDays] = useState("14");

  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams({ days: "30" });
    if (project) query.set("project", project);
    fetch(`/api/produtividade?${query}`)
      .then(async (res) => {
        if (res.status === 403) {
          if (!cancelled) setAllowed(false);
          return;
        }
        const data = await res.json();
        if (!cancelled) setPeople(data.people ?? []);
      })
      .catch(() => {
        if (!cancelled) setPeople([]);
      });
    return () => {
      cancelled = true;
    };
  }, [project, refreshKey]);

  if (!allowed) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Só o admin vê a produtividade.
      </div>
    );
  }

  if (people === null) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Carregando…
      </p>
    );
  }

  return <AtividadeChart people={people} days={days} onDaysChange={setDays} />;
}
