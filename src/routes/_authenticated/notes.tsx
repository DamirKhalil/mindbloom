import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pin, PinOff, Search } from "lucide-react";
import { pageHead } from "@/lib/head";
import { upsert, useView } from "@/lib/store";
import { QuickNote } from "@/components/mb/quick-note";
import { PageHeader, DemoBadge } from "@/components/mb/ui";
import { useQuickAdd } from "@/components/mb/quick-add";
import { demoToast } from "@/components/mb/task-row";

export const Route = createFileRoute("/_authenticated/notes")({
  head: () => pageHead("Заметки", "Заметки: надиктуйте, создавайте, закрепляйте и ищите."),
  component: NotesPage,
});

function NotesPage() {
  const v = useView();
  const { open } = useQuickAdd();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const notes = v.notes
    .filter((n) => !needle || `${n.title} ${n.body}`.toLowerCase().includes(needle))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

  return (
    <div>
      <PageHeader title="Заметки" />
      <QuickNote />
      <label className="relative mb-6 block max-w-xl">
        <span className="sr-only">Поиск по заметкам</span>
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="search"
          className="mb-input pl-12"
          placeholder="Найти заметку"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {v.notes.length === 0 ? (
        <div className="border-t border-line py-8">
          <h2 className="text-[20px] font-bold">Заметок пока нет</h2>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Мысли, списки и идеи — в одном месте.
          </p>
        </div>
      ) : notes.length === 0 ? (
        <p className="text-lg font-bold">Ничего не нашлось по запросу «{q}».</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {notes.map((n) => (
            <li key={n.id} className="notebook-page relative flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="min-w-0 break-words text-xl font-extrabold">{n.title}</h2>
                {n.demo ? (
                  <DemoBadge />
                ) : (
                  <button
                    type="button"
                    className="mb-btn mb-icon-btn h-11 min-h-11 w-11 min-w-11"
                    aria-pressed={n.pinned}
                    aria-label={n.pinned ? `Открепить «${n.title}»` : `Закрепить «${n.title}»`}
                    onClick={() => upsert("notes", { ...n, pinned: !n.pinned })}
                  >
                    {n.pinned ? (
                      <PinOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Pin className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
              {n.pinned && (
                <span className="mt-1 text-[14px] font-extrabold uppercase tracking-wider">
                  закреплено
                </span>
              )}
              <p className="mt-3 line-clamp-5 whitespace-pre-line">{n.body}</p>
              <button
                type="button"
                onClick={() => (n.demo ? demoToast() : open({ kind: "note", id: n.id }))}
                className="mb-btn mb-btn-sm mt-5 self-start mb-btn-light"
              >
                {n.demo ? "Пример" : "Открыть"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
