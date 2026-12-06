"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { useMonitor } from "@/components/Dashboard";
import { Icon } from "@/components/monitor/Icon";
import { Toaster } from "@/components/ui/sonner";
import { buildCards } from "@/lib/monitor/model";

function itemClass(active: boolean) {
  return `flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors ${
    active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  }`;
}

function Sidebar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { projectNames, activityItems, dwellMap, nowTick } = useMonitor();

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const card of buildCards(activityItems, dwellMap, nowTick)) {
      map.set(card.project, (map.get(card.project) ?? 0) + 1);
    }
    return map;
  }, [activityItems, dwellMap, nowTick]);

  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  const loading = activityItems.length === 0;
  const onHome = pathname === "/";
  const project = params.get("projeto");
  const tab = params.get("aba") ?? "cards";

  return (
    <>
      <div className="flex flex-col gap-1">
        <span className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Projetos
        </span>
        <Link href="/" className={itemClass(onHome && tab === "cards" && !project)}>
          <span className="size-2 shrink-0 rounded-full bg-foreground" />
          <span className="truncate">Todos</span>
          <span className="ml-auto text-xs text-muted-foreground">{loading ? "—" : total}</span>
        </Link>
        {projectNames.map((name) => (
          <Link
            key={name}
            href={`/?projeto=${encodeURIComponent(name)}`}
            className={itemClass(onHome && tab === "cards" && project === name)}
          >
            <span className="size-2 shrink-0 rounded-full bg-primary" />
            <span className="truncate">{name}</span>
            <span className="ml-auto text-xs text-muted-foreground">{loading ? "—" : (counts.get(name) ?? 0)}</span>
          </Link>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <span className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Geral
        </span>
        <Link href="/?aba=produtividade" className={itemClass(onHome && tab === "produtividade")}>
          <Icon name="monitoring" size={18} />
          Produtividade
        </Link>
        <Link href="/?aba=config" className={itemClass(onHome && tab === "config")}>
          <Icon name="settings" size={18} />
          Configurações
        </Link>
        <Link href="/mapa" className={itemClass(pathname.startsWith("/mapa"))}>
          <Icon name="map" size={18} />
          Mapa
        </Link>
      </div>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col gap-6 border-r border-border bg-card px-3 py-4 md:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2 text-[15px] font-bold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon name="monitoring" size={16} />
          </span>
          getnow
        </Link>
        <Suspense>
          <Sidebar />
        </Suspense>
        <div className="mt-auto flex items-center gap-2.5 rounded-lg border border-border p-2">
          <UserButton appearance={{ elements: { avatarBox: { width: 28, height: 28 } } }} />
          <span className="text-sm text-muted-foreground">Conta</span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <nav className="flex items-center gap-1 border-b border-border bg-card px-3 py-2 md:hidden">
          <Link href="/" className="rounded-lg px-2 py-1 text-sm font-semibold">
            Painel
          </Link>
          <Link href="/mapa" className="rounded-lg px-2 py-1 text-sm text-muted-foreground">
            Mapa
          </Link>
          <div className="ml-auto">
            <UserButton />
          </div>
        </nav>
        <div className="flex min-w-0 flex-1">{children}</div>
        <Toaster position="bottom-right" />
      </div>
    </div>
  );
}
