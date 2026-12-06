"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMonitor } from "@/components/Dashboard";
import { AtividadeFeed } from "@/components/monitor/AtividadeFeed";
import { CardDetailModal } from "@/components/monitor/CardDetailModal";
import { CardsTable } from "@/components/monitor/CardsTable";
import { ConfigView } from "@/components/monitor/ConfigView";
import { Icon } from "@/components/monitor/Icon";
import { NewCardForm } from "@/components/monitor/NewCardForm";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildCards,
  isDoneStatus,
  type MonitorCard,
} from "@/lib/monitor/model";
import { normalizeLocation } from "@/lib/normalize-location";
import { useCardStarts } from "@/lib/use-card-starts";

const DAY_MS = 24 * 60 * 60 * 1000;
const TABS = ["cards", "config"];

function Stat({
  label,
  value,
  hint,
  danger,
  loading,
}: {
  label: string;
  value: number;
  hint: string;
  danger?: boolean;
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <b
        className={`mt-0.5 block text-[26px] leading-tight tracking-tight ${danger && value > 0 && !loading ? "text-danger" : ""}`}
      >
        {loading ? "—" : value}
      </b>
      <em className="text-xs not-italic uppercase text-muted-foreground">
        {hint}
      </em>
    </div>
  );
}

export function PainelView() {
  const {
    activityItems,
    dwellMap,
    nowTick,
    projectNames,
    statusEvents,
    clickupTasks,
    fetchClickupTasks,
    updateClickupTaskStatus,
    syncClickupStatuses,
    syncingStatuses,
    refreshCount,
  } = useMonitor();
  const starts = useCardStarts(refreshCount);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [detail, setDetail] = useState<MonitorCard | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [prodOpen, setProdOpen] = useState(false);

  const project = params.get("projeto");
  const requested = params.get("aba");
  const tab = requested && TABS.includes(requested) ? requested : "cards";

  const allCards = useMemo(
    () => buildCards(activityItems, dwellMap, nowTick, starts),
    [activityItems, dwellMap, nowTick, starts],
  );
  const cards = useMemo(
    () =>
      project ? allCards.filter((card) => card.project === project) : allCards,
    [allCards, project],
  );

  const stale = cards.filter(
    (card) => card.elapsedMs !== null && card.elapsedMs > DAY_MS,
  ).length;
  const loading = activityItems.length === 0;
  const movedToday = useMemo(() => {
    const ids = new Set(cards.map((card) => card.id));
    const since = nowTick - DAY_MS;
    return statusEvents.filter(
      (event) => ids.has(event.taskId) && new Date(event.at).getTime() >= since,
    ).length;
  }, [statusEvents, cards, nowTick]);
  const doneWeek = useMemo(() => {
    const since = nowTick - 7 * DAY_MS;
    return clickupTasks.filter(
      (task) =>
        isDoneStatus(task.status) &&
        task.dateClosed &&
        new Date(task.dateClosed).getTime() >= since &&
        (!project ||
          normalizeLocation(task.location, projectNames) === project),
    ).length;
  }, [clickupTasks, nowTick, project, projectNames]);

  function changeTab(value: string | number | null) {
    const next = new URLSearchParams(params.toString());
    if (!value || value === "cards") next.delete("aba");
    else next.set("aba", String(value));
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] min-w-0 flex-col gap-5 px-4 py-6 md:px-8">
      <header className="flex items-center gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="m-0 text-[22px] font-semibold tracking-tight uppercase">
            {project ?? "Cards em andamento"}
          </h1>
          <p className="m-0 text-sm text-muted-foreground">
            {project
              ? "Cards abertos neste projeto."
              : "Tudo o que está aberto, num só lugar."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setProdOpen(true)}
          className="ml-auto inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          <Icon name="monitoring" size={16} />
          Produtividade
        </button>
        <button
          type="button"
          onClick={syncClickupStatuses}
          disabled={syncingStatuses}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60"
        >
          <Icon
            name="refresh"
            size={16}
            className={syncingStatuses ? "animate-spin" : undefined}
          />
          {syncingStatuses ? "Atualizando…" : "Atualizar"}
        </button>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/30 bg-primary/15 px-3.5 text-sm font-medium text-primary transition-colors hover:bg-primary/25"
        >
          + Novo card
        </button>
      </header>

      {tab === "cards" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            loading={loading}
            label="Abertos"
            value={cards.length}
            hint={project ?? "em todos os projetos"}
          />
          <Stat
            loading={loading}
            label="Parados há +24h"
            value={stale}
            hint="precisam de atenção"
            danger
          />
          <Stat
            loading={loading}
            label="Movidos nas últimas 24h"
            value={movedToday}
            hint="mudanças de status"
          />
          <Stat
            loading={loading}
            label="Concluídos na semana"
            value={doneWeek}
            hint="últimos 7 dias"
          />
        </div>
      )}

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="cards" className="px-3">
            Cards
          </TabsTrigger>
          <TabsTrigger value="config" className="px-3">
            Configurações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cards">
          <CardsTable
            cards={cards}
            onOpen={(card) => {
              setDetail(card);
              setDetailOpen(true);
            }}
          />
        </TabsContent>

        <TabsContent value="config">
          <div className="rounded-xl border border-border bg-card p-5 md:p-7">
            <ConfigView />
          </div>
        </TabsContent>
      </Tabs>

      <Sheet open={prodOpen} onOpenChange={setProdOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[88vh] w-full gap-4 overflow-y-auto bg-background p-6"
        >
          <SheetHeader className="p-0">
            <SheetTitle>Produtividade</SheetTitle>
            <SheetDescription>
              O que cada pessoa fez nos cards
              {project ? ` de ${project.toUpperCase()}` : ""}.
            </SheetDescription>
          </SheetHeader>
          {prodOpen && (
            <AtividadeFeed project={project} refreshKey={refreshCount} />
          )}
        </SheetContent>
      </Sheet>
      <CardDetailModal
        key={detail?.id ?? "none"}
        card={detail}
        open={detailOpen}
        description={
          activityItems.find((item) => item.id === detail?.id)?.content ?? ""
        }
        onClose={() => setDetailOpen(false)}
        onDecided={updateClickupTaskStatus}
        onDeleted={() => {
          setDetailOpen(false);
          fetchClickupTasks();
        }}
      />
      <NewCardForm
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreated={fetchClickupTasks}
        defaultProject={project}
      />
    </div>
  );
}
