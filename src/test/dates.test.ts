import { describe, expect, it } from "vitest";
import { addDays, addMonths, monthGrid, todayKey } from "@/lib/dates";
import { dayRhythm } from "@/lib/rhythm";

describe("dates", () => {
  it("uses the Madrid calendar day", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Madrid (UTC+1)
    expect(todayKey(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
  it("crosses month and year borders", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addMonths(2026, 12, 1)).toEqual({ y: 2027, m: 1 });
    expect(addMonths(2026, 1, -1)).toEqual({ y: 2025, m: 12 });
  });
  it("month grid starts on Monday and contains the whole month", () => {
    const g = monthGrid(2026, 12);
    expect(g[0]).toBe("2026-11-30");
    expect(g).toContain("2026-12-31");
    expect(g).toHaveLength(42);
  });
});

describe("rhythm", () => {
  it("counts only today's events and done tasks", () => {
    const r = dayRhythm(
      [{ date: "2026-11-28", start: "10:00" }, { date: "2026-11-29" }, { date: "2026-11-28" }],
      [{ done: true }, { done: false }, { done: true }],
      "2026-11-28",
    );
    expect(r.eventsCount).toBe(2);
    expect(r.tasksDone).toBe(2);
    expect(r.tasksTotal).toBe(3);
  });
});
