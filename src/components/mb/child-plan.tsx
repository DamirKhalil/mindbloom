import { Bell, BookOpen, Clock3, Dumbbell } from "lucide-react";
import type { ChildDay } from "@/lib/kids";
import { childAvatar } from "@/lib/child-avatars";
import { EventArt } from "./event-art";
import { eventKind } from "@/lib/event-kind";
import { Peeker } from "./peeker";

export function ChildPlan({ child, index = 0 }: { child: ChildDay; index?: number }) {
  const avatar = childAvatar(child.name);
  return (
    <article data-testid="kid-card" className="family-sheet min-w-0">
      <header className="flex items-center gap-3 border-b border-line pb-3">
        {avatar ? (
          <span
            className="kid-avatar shrink-0"
            style={{ ["--kid-ring" as string]: avatar.ring }}
            data-testid="kid-avatar"
          >
            <img
              src={avatar.src}
              alt={avatar.alt}
              width={64}
              height={64}
              decoding="async"
              loading="eager"
            />
          </span>
        ) : (
          <Peeker
            shape={index % 2 ? "dome" : "blob"}
            color={index % 2 ? "var(--teal)" : "var(--lilac)"}
            eyes={index % 2 ? "wink" : "open"}
            className="h-14 w-14 shrink-0"
          />
        )}
        <div className="min-w-0">
          <h3 className="break-words text-[22px] font-bold text-navy">{child.name}</h3>
          <p className="text-[14px] text-muted-foreground">План дня</p>
        </div>
      </header>
      <div className="py-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-[15px] font-bold">
            <BookOpen className="h-4 w-4" />
            Школа
          </h4>
          {child.school && (
            <span className="rounded-md bg-lilac/30 px-2 py-1 text-[14px] font-semibold">
              {child.school.start}–{child.school.end}
            </span>
          )}
        </div>
        {child.lessons.length ? (
          <ol className="grid grid-cols-2 gap-x-4 gap-y-2">
            {child.lessons.map((l, i) => (
              <li key={i} className="flex min-w-0 items-baseline gap-2 text-[15px]">
                <span className="text-[14px] text-muted-foreground">{i + 1}.</span>
                <span className="break-words">{l.title}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[15px] text-muted-foreground">
            {child.holiday ? `${child.holiday} · школьных занятий нет` : "Уроков нет"}
          </p>
        )}
      </div>
      <div className="border-t border-line pt-3">
        <h4 className="mb-2 flex items-center gap-2 text-[15px] font-bold">
          <Bell className="h-4 w-4" aria-hidden="true" />
          Кружки и занятия
        </h4>
        {child.clubs.length ? (
          <ul className="grid gap-2">
            {child.clubs.map((c, i) => (
              <li
                key={i}
                className="flex items-center justify-between gap-3 rounded-lg bg-teal/10 p-3 text-[15px]"
              >
                <div className="grid min-w-0 gap-1">
                  {c.start && (
                    <span className="flex shrink-0 items-center gap-1 font-bold">
                      <Clock3 className="h-4 w-4" />
                      {c.start}
                      {c.end ? `–${c.end}` : ""}
                    </span>
                  )}
                  <span className="min-w-0 break-words font-semibold">{c.title}</span>
                </div>
                <div className="h-12 w-12 shrink-0" aria-hidden="true">
                  <EventArt kind={eventKind(c.title)} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-muted-foreground">Занятий нет</p>
        )}
      </div>
      {child.sport && (
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[14px] font-semibold">
          <Dumbbell className="h-4 w-4" aria-hidden="true" />
          Спортивная форма
        </div>
      )}
      {child.notes.map((n, i) => (
        <p key={i} className="mt-3 border-l-2 border-teal pl-3 text-[14px]">
          {n}
        </p>
      ))}
    </article>
  );
}
