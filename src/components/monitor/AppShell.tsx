"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { useMonitor } from "@/components/Dashboard";
import { Icon } from "@/components/monitor/Icon";
import { buildCards } from "@/lib/monitor/model";

const LABEL =
  "overflow-hidden whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/side:opacity-100 group-focus-within/side:opacity-100";

function itemClass(active: boolean) {
  return `flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors ${
    active
      ? "bg-muted text-foreground"
      : "text-muted-foreground hover:bg-muted hover:text-foreground"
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
        <span
          className={`px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground ${LABEL}`}
        >
          Projetos
        </span>
        <Link
          href="/"
          className={itemClass(onHome && tab === "cards" && !project)}
        >
          <span className="flex size-[18px] shrink-0 items-center justify-center">
            <span className="size-2 rounded-full bg-foreground" />
          </span>
          <span className={`flex-1 truncate ${LABEL}`}>Todos</span>
          <span className={`text-xs text-muted-foreground ${LABEL}`}>
            {loading ? "—" : total}
          </span>
        </Link>
        {projectNames.map((name) => (
          <Link
            key={name}
            href={`/?projeto=${encodeURIComponent(name)}`}
            className={itemClass(onHome && tab === "cards" && project === name)}
          >
            <span className="flex size-[18px] shrink-0 items-center justify-center">
              <span className="size-2 rounded-full bg-primary" />
            </span>
            <span className={`flex-1 truncate ${LABEL}`}>{name}</span>
            <span className={`text-xs text-muted-foreground ${LABEL}`}>
              {loading ? "—" : (counts.get(name) ?? 0)}
            </span>
          </Link>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <span
          className={`px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground ${LABEL}`}
        >
          Geral
        </span>
        <Link
          href="/?aba=produtividade"
          className={itemClass(onHome && tab === "produtividade")}
        >
          <Icon name="monitoring" size={18} />
          <span className={LABEL}>Produtividade</span>
        </Link>
        <Link
          href="/?aba=config"
          className={itemClass(onHome && tab === "config")}
        >
          <Icon name="settings" size={18} />
          <span className={LABEL}>Configurações</span>
        </Link>
        <Link href="/mapa" className={itemClass(pathname.startsWith("/mapa"))}>
          <Icon name="map" size={18} />
          <span className={LABEL}>Mapa</span>
        </Link>
      </div>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div className="relative hidden w-14 shrink-0 md:block">
        <aside className="group/side fixed inset-y-0 left-0 z-40 flex w-14 flex-col gap-6 overflow-hidden border-r border-border bg-card px-2 py-4 transition-[width,box-shadow] duration-200 hover:w-[232px] hover:shadow-[0_12px_32px_var(--shadow-pop)] focus-within:w-[232px] focus-within:shadow-[0_12px_32px_var(--shadow-pop)]">
          <Link
            href="/"
            className="flex h-9 items-center gap-3 px-1 text-[15px] font-bold"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Icon name="monitoring" size={16} />
            </span>
            <span className={LABEL}>getnow</span>
          </Link>
          <Suspense>
            <Sidebar />
          </Suspense>
          <div className="mt-auto flex h-10 items-center gap-3 px-1">
            <span className="flex size-8 shrink-0 items-center justify-center">
              <UserButton
                appearance={{
                  elements: { avatarBox: { width: 28, height: 28 } },
                }}
              />
            </span>
            <span className={`text-sm text-muted-foreground ${LABEL}`}>
              Conta
            </span>
          </div>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <nav className="flex items-center gap-1 border-b border-border bg-card px-3 py-2 md:hidden">
          <Link href="/" className="rounded-lg px-2 py-1 text-sm font-semibold">
            Painel
          </Link>
          <Link
            href="/mapa"
            className="rounded-lg px-2 py-1 text-sm text-muted-foreground"
          >
            Mapa
          </Link>
          <div className="ml-auto">
            <UserButton />
          </div>
        </nav>
        <div className="flex min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
