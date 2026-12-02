import { describe, expect, it } from "vitest";
import { childrenOn, ensureLauraSchedule, kidsSchema } from "@/lib/kids";
import { childAvatar } from "@/lib/child-avatars";
import { slot } from "@/lib/weather";

const kids = kidsSchema.parse({
  children: [{ name: "Альберт", lessons: { wed: [{ start: "09:00", title: "Физкультура" }] }, clubs: [{ day: "wed", start: "18:00", title: "Английский" }] }],
});

describe("children schedule", () => {
  it("Wednesday shows Albert's English at 18:00 and sport kit", () => {
    const [a] = childrenOn(kids, "2026-12-02", null); // Wednesday
    expect(a!.clubs[0]).toMatchObject({ title: "Английский", start: "18:00" });
    expect(a!.sport).toBe(true);
    expect(a!.swim).toBe(false);
  });
  it("school holiday hides lessons but keeps clubs", () => {
    const [a] = childrenOn(kids, "2026-12-02", "Каникулы");
    expect(a!.lessons).toHaveLength(0);
    expect(a!.clubs).toHaveLength(1);
  });
  it("repairs Laura weekly clubs without duplicates", () => {
    const raw = kidsSchema.parse({
      children: [
        {
          name: "Лаура",
          clubs: [
            { day: "tue", start: "17:00", title: "Математика" },
            { day: "tue", start: "18:00", title: "Математика" },
            { day: "wed", start: "18:00", title: "Английский" },
            { day: "thu", start: "17:30", title: "Плавание" },
          ],
        },
      ],
    });
    const { kids: fixed, changed } = ensureLauraSchedule(raw);
    expect(changed).toBe(true);
    const laura = fixed.children[0]!;
    expect(laura.clubs.filter((c) => /математ/i.test(c.title))).toHaveLength(1);
    expect(laura.clubs.find((c) => c.day === "tue")).toMatchObject({ start: "18:00", title: "Математика" });
    expect(laura.clubs.find((c) => c.day === "wed")).toMatchObject({
      start: "18:30",
      title: "Английский с Валерией",
    });
    expect(laura.clubs.some((c) => c.day === "thu" && /плаван/i.test(c.title))).toBe(true);
    expect(ensureLauraSchedule(fixed).changed).toBe(false);
    const tue = childrenOn(fixed, "2026-12-01", null)[0]; // Tuesday
    const wed = childrenOn(fixed, "2026-12-02", null)[0]; // Wednesday
    expect(tue!.clubs).toEqual([expect.objectContaining({ title: "Математика", start: "18:00" })]);
    expect(wed!.clubs[0]).toMatchObject({ title: "Английский с Валерией", start: "18:30" });
  });
  it("maps Albert and Laura photo avatars", () => {
    expect(childAvatar("Альберт")?.src).toMatch(/albert/i);
    expect(childAvatar("Лаура")?.src).toMatch(/laura/i);
    expect(childAvatar("Albert")?.alt).toBe("Альберт");
  });
});

describe("weather slots", () => {
  const h = (hh: number, temp: number) => ({ time: `2026-11-29T${String(hh).padStart(2, "0")}:00`, temp, prob: hh, precip: 0, code: 1 });
  it("day window is 12–17 and evening 18–22", () => {
    const hours = Array.from({ length: 24 }, (_, i) => h(i, i));
    expect(slot(hours, 12, 17)).toMatchObject({ tMin: 12, tMax: 17, prob: 17 });
    expect(slot(hours, 18, 22)).toMatchObject({ tMin: 18, tMax: 22 });
  });
});
