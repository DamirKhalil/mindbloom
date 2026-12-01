import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 grid gap-5 md:flex md:items-end md:justify-between">
      <div className="min-w-0">
        {kicker && <p className="mb-2 text-sm font-bold uppercase tracking-[0.06em] text-muted-foreground">{kicker}</p>}
        <h1 className="mb-display text-[32px] md:text-[46px]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  );
}

export function EmptyState({ art, title, text, action, className }: { art?: ReactNode; title: string; text: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-card grid items-center gap-6 overflow-hidden bg-card p-6 md:p-8", !!art && "md:grid-cols-[260px_minmax(0,1fr)]", className)}>
      {art && <div className="w-full">{art}</div>}
      <div className="min-w-0">
        <h2 className="mb-display text-3xl md:text-4xl">{title}</h2>
        <p className="mt-3 max-w-prose text-muted-foreground">{text}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-line bg-rose px-2 py-0.5 text-[14px] font-extrabold uppercase tracking-wider">
      пример
    </span>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      {children}
      {hint && <span className="text-[14px] text-muted-foreground">{hint}</span>}
    </label>
  );
}
