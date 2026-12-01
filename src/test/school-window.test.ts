import { describe, expect, it } from "vitest";
import { childrenOn, kidsSchema } from "@/lib/kids";

describe("single school window", () => {
  const old = {
    children: [
      {
        name: "Ребёнок",
        lessons: {
          mon: [
            { title: "Первый", start: "12:00" },
            { title: "Второй", start: "09:00" },
          ],
        },
      },
    ],
    exceptions: [],
  };
  it("old schedule receives 09:00–16:45 without changing subjects or their order", () => {
    const kids = kidsSchema.parse(old);
    const child = childrenOn(kids, "2026-11-30", null)[0];
    expect(child?.school).toEqual({ start: "09:00", end: "16:45" });
    expect(child?.lessons.map((l) => l.title)).toEqual(["Первый", "Второй"]);
    expect(kids.children[0]?.lessons.mon).toEqual(old.children[0]?.lessons.mon);
  });
  it("school window is configurable and hidden when lessons are cancelled", () => {
    const kids = kidsSchema.parse({
      children: [{ ...old.children[0], school: { start: "08:30", end: "15:00" } }],
    });
    expect(childrenOn(kids, "2026-11-30", null)[0]?.school).toEqual({
      start: "08:30",
      end: "15:00",
    });
    expect(childrenOn(kids, "2026-11-30", "Каникулы")[0]?.school).toBeNull();
    expect(
      kidsSchema.safeParse({
        children: [{ name: "Ребёнок", school: { start: "16:45", end: "09:00" } }],
      }).success,
    ).toBe(false);
  });
  it("remaining MMA club requires sports kit even on a school holiday", () => {
    const kids = kidsSchema.parse({
      children: [{ name: "Ребёнок", clubs: [{ day: "mon", title: "ММА", start: "18:30" }] }],
    });
    expect(childrenOn(kids, "2026-11-30", "Каникулы")[0]?.sport).toBe(true);
  });
});
