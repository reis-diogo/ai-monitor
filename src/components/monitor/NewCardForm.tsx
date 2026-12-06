"use client";

import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Check, Code, ExternalLink, LoaderCircle, Plus } from "lucide-react";

type Option = { id: string; name: string };
type ListOption = { listId: string; label: string };
type Created = {
  id: string;
  customId: string | null;
  url: string;
  status: string | null;
};

const FIELD =
  "w-full rounded-[9px] border border-line-input bg-surface-raised px-3 text-sm text-foreground outline-none transition-colors placeholder:text-faint focus:border-primary";

export function NewCardForm({
  open,
  onClose,
  onCreated,
  defaultProject,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  defaultProject?: string | null;
}) {
  const [lists, setLists] = useState<ListOption[]>([]);
  const [listId, setListId] = useState("");
  const [options, setOptions] = useState<Option[] | null>(null);
  const [initialStatus, setInitialStatus] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [projectId, setProjectId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [prompt, setPrompt] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const query = listId ? `?list=${encodeURIComponent(listId)}` : "";
    fetch(`/api/clickup/new-card${query}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const projects: Option[] | null = data.projects ?? null;
        setLists(data.lists ?? []);
        if (!listId && data.listId) setListId(data.listId);
        setOptions(projects);
        setInitialStatus(data.initialStatus ?? null);
        setLoadError(data.error ?? null);
        const match =
          defaultProject && projects
            ? projects.find(
                (option) =>
                  option.name.trim().toLowerCase() ===
                  defaultProject.trim().toLowerCase(),
              )
            : null;
        setProjectId(match ? match.id : "");
      })
      .catch(() => {
        if (!cancelled) setLoadError("Não foi possível carregar as listas.");
      });
    const focus = setTimeout(() => nameRef.current?.focus(), 180);
    return () => {
      cancelled = true;
      clearTimeout(focus);
    };
  }, [open, defaultProject, listId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/clickup/new-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          projectId,
          listId,
          startDate,
          dueDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message = data.error ?? "Não foi possível criar o card.";
        setError(message);
        toast.error(message);
        return;
      }
      setCreated(data.task);
      setPrompt(data.prompt ?? "");
      setPromptError(data.promptError ?? null);
      setCopied(false);
      onCreated();
      toast.success("Card criado no ClickUp");
    } catch {
      setError("Não foi possível criar o card.");
      toast.error("Não foi possível criar o card.");
    } finally {
      setSending(false);
    }
  }

  function again() {
    setCreated(null);
    setPrompt("");
    setPromptError(null);
    setCopied(false);
    setName("");
    setDescription("");
    setStartDate("");
    setDueDate("");
    setError(null);
    setTimeout(() => nameRef.current?.focus(), 50);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setPromptError(
        "Não foi possível copiar. Selecione o texto e copie manualmente.",
      );
    }
  }

  const ready =
    name.trim().length > 0 &&
    listId !== "" &&
    (options === null || projectId !== "") &&
    !sending;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && !sending && onClose()}>
      <SheetContent
        side="right"
        className="w-full gap-4 overflow-y-auto bg-card p-6 data-[side=right]:sm:max-w-[440px]"
      >
        <SheetHeader className="p-0">
          <SheetTitle>Novo card</SheetTitle>
        </SheetHeader>

        {created ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1 rounded-xl border border-line-card bg-surface-raised p-4 text-sm">
              <span className="font-semibold text-ok">
                Card criado no ClickUp
              </span>
              <span className="text-muted-foreground">
                {created.customId ?? created.id} · status &ldquo;
                {created.status ?? "padrão da lista"}&rdquo;
              </span>
            </div>
            {prompt ? (
              <button
                type="button"
                onClick={copyPrompt}
                className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                {copied ? <Check size={16} /> : <Code size={16} />}
                {copied ? "Prompt copiado" : "Copiar prompt do arquiteto"}
              </button>
            ) : (
              <span className="text-xs text-warn">
                {promptError ?? "Prompt do arquiteto indisponível."}
              </span>
            )}
            {prompt && (
              <span className="text-xs text-muted-foreground">
                Cole no Claude Code na sua máquina. O arquiteto vai conversar
                com você e, ao esclarecer tudo, move o card para &ldquo;validar
                solução&rdquo;.
              </span>
            )}
            <div className="flex gap-2">
              <a
                href={created.url}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <ExternalLink size={16} />
                Abrir no ClickUp
              </a>
              <button
                type="button"
                onClick={again}
                className="h-10 rounded-[10px] border border-line-input px-4 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
              >
                Criar outro
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
              Link monitorado
              <Select
                value={listId || null}
                onValueChange={(value) => {
                  if (!value) return;
                  setOptions(null);
                  setInitialStatus(null);
                  setListId(value);
                }}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue>
                    {(value: string | null) =>
                      value
                        ? (lists.find((item) => item.listId === value)?.label ??
                          value)
                        : "Nenhum link monitorado"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {lists.map((item) => (
                    <SelectItem key={item.listId} value={item.listId}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            {options && (
              <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                Projeto
                <Select
                  value={projectId || null}
                  onValueChange={(value) => setProjectId(value ?? "")}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue>
                      {(value: string | null) =>
                        value
                          ? (options.find((option) => option.id === value)
                              ?.name ?? value)
                          : "Escolha o projeto"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        {option.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            )}
            <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
              Título
              <input
                ref={nameRef}
                value={name}
                maxLength={200}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: US 01 - Criar Record Type Venda"
                className={`${FIELD} h-10`}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
              Descrição
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={5}
                placeholder="Contexto, regras e critérios de aceite"
                className={`${FIELD} resize-y py-2.5`}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                Início
                <input
                  type="date"
                  value={startDate}
                  max={dueDate || undefined}
                  onChange={(event) => setStartDate(event.target.value)}
                  className={`${FIELD} h-10`}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                Fim
                <input
                  type="date"
                  value={dueDate}
                  min={startDate || undefined}
                  onChange={(event) => setDueDate(event.target.value)}
                  className={`${FIELD} h-10`}
                />
              </label>
            </div>

            {(error || loadError) && (
              <span className="text-xs text-danger">{error ?? loadError}</span>
            )}

            <button
              type="submit"
              disabled={!ready}
              className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? <LoaderCircle size={18} /> : <Plus size={18} />}
              {sending ? "Criando…" : "Criar card"}
            </button>
            <span className="text-[11px] text-faint">
              Cria uma tarefa real na lista escolhida do ClickUp
              {initialStatus ? (
                <>, no status &ldquo;{initialStatus}&rdquo;</>
              ) : (
                ""
              )}
              .
            </span>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
