import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { legacyRows } from "@/lib/store";

describe("legacyRows", () => {
  const blob = {
    events: [
      { id: "e1", title: "Занятие Альберта по программированию", date: "2026-11-29", start: "17:00" },
      { id: "demo-e1", title: "Пример", date: "2026-11-29", demo: true },
    ],
    notes: [{ id: "n1", title: "a", body: "b", pinned: false, updatedAt: 1 }],
  };
  it("imports user records unchanged, keyed by their original id, for the given owner", () => {
    const { items } = legacyRows(blob as never, "u1");
    const ev = items.find((r) => r.item_id === "e1")!;
    expect(ev.user_id).toBe("u1");
    expect(ev.data).toEqual(blob.events[0]); // date stays 29, no end added
  });
  it("never imports demo items", () => {
    expect(legacyRows(blob as never, "u1").items.map((r) => r.item_id).sort()).toEqual(["e1", "n1"]);
  });
  it("skips an empty children schedule", () => {
    expect(legacyRows({ kids: { children: [], exceptions: [] } } as never, "u1").docs).toEqual([]);
  });
});
