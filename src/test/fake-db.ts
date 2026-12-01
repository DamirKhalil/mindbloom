// Minimal in-memory stand-in for the admin database client, enough for server logic tests.
type Row = Record<string, unknown>;
type Filter = (r: Row) => boolean;

export function fakeDb(seed: Record<string, Row[]> = {}, opts: { failWrites?: string[] } = {}) {
  const tables: Record<string, Row[]> = Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, v.map((r) => ({ ...r }))]));
  const t = (n: string) => (tables[n] ??= []);
  const parseList = (s: string) => s.replace(/^\(|\)$/g, "").split(",").filter(Boolean).map((x) => x.replace(/^"|"$/g, ""));
  function from(name: string) {
    const filters: Filter[] = [];
    let op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
    let payload: Row[] = []; let patch: Row = {}; let conflict: string[] = []; let ignore = false;
    let single: "one" | "maybe" | null = null; let head = false; let lim = Infinity;
    const chain: Record<string, unknown> = {
      select: (_c?: string, o?: { head?: boolean }) => { if (o?.head) head = true; return chain; },
      eq: (c: string, v: unknown) => { filters.push((r) => r[c] === v); return chain; },
      is: (c: string, v: unknown) => { filters.push((r) => (r[c] ?? null) === v); return chain; },
      gt: (c: string, v: string) => { filters.push((r) => String(r[c]) > v); return chain; },
      gte: (c: string, v: string) => { filters.push((r) => String(r[c]) >= v); return chain; },
      lte: (c: string, v: string) => { filters.push((r) => String(r[c]) <= v); return chain; },
      in: (c: string, v: unknown[]) => { filters.push((r) => v.includes(r[c])); return chain; },
      not: (c: string, o: string, v: unknown) => { filters.push(o === "in" ? (r) => !parseList(String(v)).includes(String(r[c])) : (r) => (r[c] ?? null) !== v); return chain; },
      order: () => chain, limit: (n: number) => { lim = n; return chain; },
      maybeSingle: () => { single = "maybe"; return chain; }, single: () => { single = "one"; return chain; },
      insert: (rows: Row | Row[]) => { op = "insert"; payload = ([] as Row[]).concat(rows); return chain; },
      upsert: (rows: Row | Row[], o?: { onConflict?: string; ignoreDuplicates?: boolean }) => { op = "upsert"; payload = ([] as Row[]).concat(rows); conflict = o?.onConflict?.split(",") ?? ["id"]; ignore = !!o?.ignoreDuplicates; return chain; },
      update: (p: Row) => { op = "update"; patch = p; return chain; },
      delete: () => { op = "delete"; return chain; },
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve().then(() => {
        if (op !== "select" && opts.failWrites?.includes(name)) return { data: null, error: { message: "offline" } };
        const rows = t(name);
        const match = () => rows.filter((r) => filters.every((f) => f(r)));
        let data: Row[] = [];
        if (op === "select") data = match().slice(0, lim);
        if (op === "insert") {
          for (const r of payload) {
            const row = { id: crypto.randomUUID(), gateway_app_user_id: crypto.randomUUID(), ...r };
            if (name === "google_event_writes" && rows.some((x) => x["user_id"] === row["user_id"] && x["idempotency_key"] === row["idempotency_key"])) return { data: null, error: { code: "23505", message: "dup" } };
            rows.push(row); data.push(row);
          }
        }
        if (op === "upsert") for (const r of payload) {
          const ex = rows.find((x) => conflict.every((k) => x[k] === r[k]));
          if (ex) { if (!ignore) { Object.assign(ex, r); data.push(ex); } } else { const row = { id: crypto.randomUUID(), ...r }; rows.push(row); data.push(row); }
        }
        if (op === "update") { data = match(); data.forEach((r) => Object.assign(r, patch)); }
        if (op === "delete") { data = match(); tables[name] = rows.filter((r) => !data.includes(r)); }
        if (head) return { data: null, count: data.length, error: null };
        if (single) return { data: data[0] ?? null, error: single === "one" && !data[0] ? { message: "none" } : null };
        return { data, error: null };
      }).then(resolve, reject),
    };
    return chain;
  }
  return { from, tables };
}
