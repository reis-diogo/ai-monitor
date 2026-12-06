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
  ChartTooltipContent,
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

function label(key: string): string {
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
        row[`p${index}`] = day ? day.created + day.moved + day.commented : 0;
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
          <CardDescription>
            Criações, movimentações e comentários por dia
          </CardDescription>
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
          className="aspect-auto h-[250px] w-full"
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
              tickFormatter={label}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => label(String(value))}
                  indicator="dot"
                />
              }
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
