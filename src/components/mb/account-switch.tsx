import { cn } from "@/lib/utils";

/** Compact segmented switch: All / each family Google account. */
export function AccountSwitch({ accounts, value, onChange, label }: { accounts: { id: string; label: string }[]; value: string | null; onChange: (v: string | null) => void; label: string }) {
  if (accounts.length < 2) return null;
  const opts = [{ id: null as string | null, label: "Все" }, ...accounts];
  return (
    <div role="radiogroup" aria-label={label} className="flex max-w-full flex-wrap gap-1 rounded-full border border-line bg-card p-1" data-testid="account-switch">
      {opts.map((o) => (
        <button key={o.id ?? "all"} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cn("min-h-10 min-w-0 rounded-full px-3 text-[14px] font-bold break-words", value === o.id ? "bg-ink text-white" : "text-ink hover:bg-milk")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
