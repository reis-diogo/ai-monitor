"use client";

import type { MonitorCard } from "@/lib/monitor/model";
import { formatSpan } from "@/lib/monitor/model";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STALE_MS = 24 * 60 * 60 * 1000;

export function CardsTable({
  cards,
  onOpen,
}: {
  cards: MonitorCard[];
  onOpen: (card: MonitorCard) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Card</TableHead>
            <TableHead>Título</TableHead>
            <TableHead>Projeto</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Responsável</TableHead>
            <TableHead>Parado há</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cards.map((card) => {
            const stale = card.elapsedMs !== null && card.elapsedMs > STALE_MS;
            return (
              <TableRow key={card.id} className="cursor-pointer" onClick={() => onOpen(card)}>
                <TableCell className="font-mono text-xs text-muted-foreground">{card.customId}</TableCell>
                <TableCell className="max-w-[420px] truncate font-medium">{card.title}</TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                    <span className="size-1.5 rounded-full bg-primary" />
                    {card.project}
                  </span>
                </TableCell>
                <TableCell>
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                    style={
                      card.color
                        ? { background: `${card.color}22`, color: card.color }
                        : undefined
                    }
                  >
                    {card.status}
                  </span>
                </TableCell>
                <TableCell>{card.assignees.length ? card.assignees.join(", ") : card.owner}</TableCell>
                <TableCell>
                  <span
                    className={
                      stale
                        ? "rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger"
                        : "text-xs text-muted-foreground"
                    }
                  >
                    {card.elapsedMs === null ? "sem registro" : formatSpan(card.elapsedMs)}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
          {!cards.length && (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                Nenhum card aberto.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
