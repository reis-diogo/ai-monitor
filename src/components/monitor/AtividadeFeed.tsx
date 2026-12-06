"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AtividadeChart,
  personColor,
} from "@/components/monitor/AtividadeChart";
import type { ActivityKind, PersonSummary } from "@/lib/productivity-store";

type Entry = {
  at: string;
  who: string;
  kind: ActivityKind;
  project: string;
  card: string;
  title: string | null;
  from: string | null;
  to: string | null;
  detail: string | null;
};

const TZ = "America/Sao_Paulo";

function dayLabel(iso: string): string {
  const key = (value: Date) =>
    value.toLocaleDateString("sv-SE", { timeZone: TZ });
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  if (key(date) === key(today)) return "Hoje";
  if (key(date) === key(yesterday)) return "Ontem";
  return date.toLocaleDateString("pt-BR", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function hour(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-[22px] items-center rounded-md bg-muted px-2 text-xs font-semibold uppercase tracking-wide text-foreground">
      {children}
    </span>
  );
}

function Sentence({ entry }: { entry: Entry }) {
  const card = (
    <span className="font-mono text-xs text-foreground">{entry.card}</span>
  );
  if (entry.kind === "created")
    return (
      <>
        criou o card {card} em <Chip>{entry.project}</Chip>
      </>
    );
  if (entry.kind === "status")
    return (
      <>
        moveu {card} de {entry.from ? <Chip>{entry.from}</Chip> : "—"} para{" "}
        {entry.to ? <Chip>{entry.to}</Chip> : "—"}
      </>
    );
  if (entry.kind === "comment") return <>comentou em {card}</>;
  return (
    <>
      mudou o responsável de {card}
      {entry.detail ? (
        <>
          {" "}
          para <Chip>{entry.detail}</Chip>
        </>
      ) : null}
    </>
  );
}

export function AtividadeFeed({
  project,
  refreshKey,
}: {
  project: string | null;
  refreshKey: number;
}) {
  const [people, setPeople] = useState<PersonSummary[] | null>(null);
  const [allowed, setAllowed] = useState(true);
  const [who, setWho] = useState<string | null>(null);
  const [days, setDays] = useState("14");
  const [now] = useState(() => Date.now());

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

  const entries = useMemo(() => {
    const all: Entry[] = [];
    const since = now - Number(days) * 86400000;
    for (const person of people ?? []) {
      for (const item of person.timeline)
        if (new Date(item.at).getTime() >= since)
          all.push({ ...item, who: person.name });
    }
    return all.sort((a, b) => b.at.localeCompare(a.at));
  }, [people, days, now]);

  const names = useMemo(
    () => (people ?? []).map((person) => person.name),
    [people],
  );
  const visible = who ? entries.filter((entry) => entry.who === who) : entries;

  if (!allowed) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Só o admin vê a produtividade.
      </div>
    );
  }

  const groups: { day: string; items: Entry[] }[] = [];
  for (const entry of visible) {
    const day = dayLabel(entry.at);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(entry);
    else groups.push({ day, items: [entry] });
  }

  return (
    <div className="flex flex-col gap-4">
      <AtividadeChart
        people={people ?? []}
        days={days}
        onDaysChange={setDays}
      />
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <b className="text-sm">Atividade</b>
          <div className="ml-auto flex flex-wrap gap-1.5">
            {[null, ...names].map((name) => (
              <button
                key={name ?? "todos"}
                type="button"
                onClick={() => setWho(name)}
                className={`h-7 rounded-full border px-3 text-xs font-medium transition-colors ${
                  who === name
                    ? "border-border bg-muted text-foreground"
                    : "border-dashed border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {name && (
                  <span
                    className="mr-1.5 inline-block size-2 rounded-full align-middle"
                    style={{ background: personColor(names.indexOf(name)) }}
                  />
                )}
                {name ?? "Todos"}
              </button>
            ))}
          </div>
        </div>

        <div className="px-5 pb-4">
          {people === null && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Carregando…
            </p>
          )}
          {people !== null && !groups.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Sem atividade no período.
            </p>
          )}
          {groups.map((group) => (
            <section key={group.day}>
              <h3 className="m-0 pb-1.5 pt-4 text-xs font-semibold text-muted-foreground">
                {group.day}
              </h3>
              {group.items.map((entry, index) => (
                <div
                  key={`${entry.at}-${entry.card}-${index}`}
                  className="relative flex flex-wrap items-center gap-2 border-l border-border py-2 pl-[18px] text-sm text-muted-foreground before:absolute before:-left-[4px] before:top-1/2 before:size-[7px] before:-translate-y-1/2 before:rounded-full before:bg-border"
                >
                  <b className="font-semibold">{entry.who}</b>
                  <Sentence entry={entry} />
                  <span className="ml-auto text-[13px]">{hour(entry.at)}</span>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
