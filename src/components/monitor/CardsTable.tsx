"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatSpan, type MonitorCard } from "@/lib/monitor/model";

const STALE_MS = 24 * 60 * 60 * 1000;

type SortKey =
  "customId" | "title" | "project" | "status" | "owner" | "elapsedMs";

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "customId", label: "Card" },
  { key: "title", label: "Título" },
  { key: "project", label: "Projeto" },
  { key: "status", label: "Status" },
  { key: "owner", label: "Responsável" },
  { key: "elapsedMs", label: "Parado há" },
];

function peopleOf(card: MonitorCard): string[] {
  return card.assignees.length ? card.assignees : [card.owner];
}

function sortValue(card: MonitorCard, key: SortKey): string | number {
  if (key === "owner") return peopleOf(card).join(", ").toLowerCase();
  if (key === "elapsedMs") return card.elapsedMs ?? -1;
  return card[key].toLowerCase();
}

export function CardsTable({
  cards,
  onOpen,
}: {
  cards: MonitorCard[];
  onOpen: (card: MonitorCard) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [who, setWho] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({
    key: "elapsedMs",
    dir: -1,
  });

  const statuses = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of cards)
      counts.set(card.status, (counts.get(card.status) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [cards]);

  const names = useMemo(
    () =>
      [...new Set(cards.flatMap(peopleOf))].sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    [cards],
  );

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = cards.filter(
      (card) =>
        (!status || card.status === status) &&
        (!who || peopleOf(card).includes(who)) &&
        (!term ||
          `${card.customId} ${card.title} ${card.project} ${peopleOf(card).join(" ")}`
            .toLowerCase()
            .includes(term)),
    );
    return filtered.sort((a, b) => {
      const left = sortValue(a, sort.key);
      const right = sortValue(b, sort.key);
      return (left > right ? 1 : left < right ? -1 : 0) * sort.dir;
    });
  }, [cards, query, status, who, sort]);

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 1 ? -1 : 1 }
        : { key, dir: 1 },
    );
  }

  const filtering = Boolean(query || status || who);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar card, projeto ou pessoa…"
          aria-label="Buscar cards"
          className="h-9 max-w-[340px] min-w-[200px] flex-1"
        />
        <Select
          value={who || "todos"}
          onValueChange={(value) =>
            setWho(!value || value === "todos" ? "" : value)
          }
        >
          <SelectTrigger className="h-9 w-[220px]" aria-label="Responsável">
            <SelectValue>
              {(value: string) =>
                value === "todos" ? "Todos os responsáveis" : value
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os responsáveis</SelectItem>
            {names.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map(([name, count]) => (
            <button
              key={name}
              type="button"
              aria-pressed={status === name}
              onClick={() => setStatus(status === name ? null : name)}
              className={`h-7 rounded-full border px-3 text-xs font-medium uppercase transition-colors ${
                status === name
                  ? "border-border bg-muted text-foreground"
                  : "border-dashed border-border text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {name} <span className="opacity-60">{count}</span>
            </button>
          ))}
        </div>
        {filtering && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus(null);
              setWho("");
            }}
            className="h-7 rounded-full px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Limpar
          </button>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((column) => (
              <TableHead
                key={column.key}
                aria-sort={
                  sort.key === column.key
                    ? sort.dir === 1
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleSort(column.key)}
                  className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                >
                  {column.label}
                  <span className="text-[10px] opacity-60">
                    {sort.key === column.key
                      ? sort.dir === 1
                        ? "▲"
                        : "▼"
                      : ""}
                  </span>
                </button>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((card) => {
            const stale = card.elapsedMs !== null && card.elapsedMs > STALE_MS;
            return (
              <TableRow
                key={card.id}
                className="cursor-pointer"
                onClick={() => onOpen(card)}
              >
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {card.customId}
                </TableCell>
                <TableCell className="max-w-[420px] truncate font-medium">
                  {card.title}
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium uppercase">
                    <span className="size-1.5 rounded-full bg-primary" />
                    {card.project}
                  </span>
                </TableCell>
                <TableCell>
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium uppercase"
                    style={
                      card.color
                        ? { background: `${card.color}22`, color: card.color }
                        : undefined
                    }
                  >
                    {card.status}
                  </span>
                </TableCell>
                <TableCell>{peopleOf(card).join(", ")}</TableCell>
                <TableCell>
                  <span
                    className={
                      stale
                        ? "rounded-full bg-danger/10 px-2 py-0.5 font-mono text-xs font-medium text-danger"
                        : "font-mono text-xs text-muted-foreground"
                    }
                  >
                    {card.elapsedMs === null
                      ? "sem registro"
                      : formatSpan(card.elapsedMs)}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
          {!rows.length && (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-muted-foreground"
              >
                {filtering
                  ? "Nenhum card encontrado para esse filtro."
                  : "Nenhum card aberto."}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex items-center gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span>
          {rows.length} de {cards.length} cards
        </span>
        <span className="ml-auto">
          Clique numa linha para abrir os detalhes
        </span>
      </div>
    </div>
  );
}
