import { describe, expect, it } from "vitest";
import { childrenOn, kidsSchema } from "@/lib/kids";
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
});

describe("weather slots", () => {
  const h = (hh: number, temp: number) => ({ time: `2026-11-29T${String(hh).padStart(2, "0")}:00`, temp, prob: hh, precip: 0, code: 1 });
  it("day window is 12–17 and evening 18–22", () => {
    const hours = Array.from({ length: 24 }, (_, i) => h(i, i));
    expect(slot(hours, 12, 17)).toMatchObject({ tMin: 12, tMax: 17, prob: 17 });
    expect(slot(hours, 18, 22)).toMatchObject({ tMin: 18, tMax: 22 });
  });
});
