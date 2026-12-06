"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PersonSummary } from "@/lib/productivity-store";

export const RANGES = [
  { value: "7", label: "Últimos 7 dias" },
  { value: "14", label: "Últimos 14 dias" },
  { value: "30", label: "Últimos 30 dias" },
];

const PALETTE = [
  "#7014d8",
  "#1f9d55",
  "#e08a00",
  "#d9382c",
  "#0b7fd6",
  "#c2188f",
  "#0f9d9a",
  "#6b7280",
];

const TZ = "America/Sao_Paulo";

export function personColor(index: number): string {
  return PALETTE[index % PALETTE.length];
}

function dayKey(date: Date): string {
  return date.toLocaleDateString("sv-SE", { timeZone: TZ });
}

function dayLabel(key: string): string {
  return new Date(`${key}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
  });
}

export function AtividadeChart({
  people,
  days,
  onDaysChange,
}: {
  people: PersonSummary[];
  days: string;
  onDaysChange: (value: string) => void;
}) {
  const [now] = useState(() => Date.now());
  const { data, config } = useMemo(() => {
    const keys: string[] = [];
    for (let i = Number(days) - 1; i >= 0; i--)
      keys.push(dayKey(new Date(now - i * 86400000)));

    const config: ChartConfig = {};
    people.forEach((person, index) => {
      config[`p${index}`] = { label: person.name, color: personColor(index) };
    });

    const data = keys.map((date) => {
      const row: Record<string, string | number> = { date };
      people.forEach((person, index) => {
        const day = person.byDay[date];
        row[`p${index}`] = day?.moved ?? 0;
      });
      return row;
    });
    return { data, config };
  }, [people, days, now]);

  return (
    <Card className="pt-0">
      <CardHeader className="flex items-center gap-2 space-y-0 border-b py-5 sm:flex-row">
        <div className="grid flex-1 gap-1">
          <CardTitle>Atividade por pessoa</CardTitle>
          <CardDescription>Cards movidos de status por dia</CardDescription>
        </div>
        <Select
          value={days}
          onValueChange={(value) => value && onDaysChange(value)}
        >
          <SelectTrigger
            className="w-[170px] rounded-lg sm:ml-auto"
            aria-label="Período"
          >
            <SelectValue>
              {(value: string) =>
                RANGES.find((range) => range.value === value)?.label
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            {RANGES.map((range) => (
              <SelectItem
                key={range.value}
                value={range.value}
                className="rounded-lg"
              >
                {range.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer
          config={config}
          className="aspect-auto h-[300px] w-full"
        >
          <AreaChart data={data}>
            <defs>
              {people.map((person, index) => (
                <linearGradient
                  key={person.name}
                  id={`fill-p${index}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor={`var(--color-p${index})`}
                    stopOpacity={0.8}
                  />
                  <stop
                    offset="95%"
                    stopColor={`var(--color-p${index})`}
                    stopOpacity={0.1}
                  />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={dayLabel}
            />
            <ChartTooltip
              cursor={false}
              position={{ y: 0 }}
              allowEscapeViewBox={{ x: false, y: true }}
              wrapperStyle={{ zIndex: 50, pointerEvents: "none" }}
              content={({ active, label }) => {
                if (!active || typeof label !== "string") return null;
                const rows = people
                  .map((person, index) => {
                    const merged: Record<string, number> = {};
                    for (const [project, count] of Object.entries(
                      person.movedByDayProject[label] ?? {},
                    ))
                      merged[project.toUpperCase()] =
                        (merged[project.toUpperCase()] ?? 0) + count;
                    return {
                      person,
                      index,
                      projects: Object.entries(merged).sort(
                        (a, b) => b[1] - a[1],
                      ),
                    };
                  })
                  .filter((row) => row.projects.length);
                return (
                  <div className="grid gap-2 rounded-lg border border-border/50 bg-background px-3 py-2 text-xs shadow-xl">
                    <b className="text-sm">{dayLabel(label)}</b>
                    {!rows.length && (
                      <span className="text-muted-foreground">
                        Sem atividade
                      </span>
                    )}
                    <div
                      className={`grid gap-x-6 gap-y-1.5 ${rows.length > 4 ? "grid-cols-2" : ""}`}
                    >
                      {rows.map(({ person, index, projects }) => (
                        <div key={person.name} className="grid gap-0.5">
                          <div className="flex items-center gap-2 font-medium">
                            <span
                              className="size-2.5 shrink-0 rounded-[2px]"
                              style={{ background: personColor(index) }}
                            />
                            {person.name}
                            <span className="ml-auto tabular-nums">
                              {projects.reduce((sum, [, n]) => sum + n, 0)}
                            </span>
                          </div>
                          <div className="pl-[18px] text-muted-foreground">
                            {projects
                              .map(([project, count]) => `${project} ${count}`)
                              .join(" · ")}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }}
            />
            {people.map((person, index) => (
              <Area
                key={person.name}
                dataKey={`p${index}`}
                type="natural"
                fill={`url(#fill-p${index})`}
                stroke={`var(--color-p${index})`}
                stackId="a"
              />
            ))}
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
