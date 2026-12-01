import { expect, it } from "vitest";
import { childrenOn, kidsSchema } from "@/lib/kids";

// Synthetic rule fixture, not a bundled personal schedule or a seed.
const kids = kidsSchema.parse({
  children: [
    {
      name: "Ребёнок",
      school: { start: "09:00", end: "16:45" },
      lessons: {
        mon: [{ title: "Предмет" }],
        tue: [{ title: "Предмет" }],
        wed: [{ title: "Предмет" }],
        thu: [{ title: "Предмет" }],
        fri: [{ title: "Предмет" }],
      },
      clubs: [
        { day: "mon", title: "Акроданс", start: "17:30" },
        ...["mon", "thu", "fri"].map((day) => ({ day, title: "ММА", start: "18:30" })),
        ...["tue", "wed"].map((day) => ({ day, title: "Английский", start: "18:00" })),
      ],
    },
  ],
});
it.each(["2026-11-30", "2026-12-03", "2026-12-04"])("MMA appears once at 18:30 on %s", (date) => {
  expect(childrenOn(kids, date, null)[0]?.clubs.filter((c) => c.title === "ММА")).toEqual([
    {
      title: "ММА",
      day: date === "2026-11-30" ? "mon" : date === "2026-12-03" ? "thu" : "fri",
      start: "18:30",
    },
  ]);
});
it.each(["2026-12-01", "2026-12-02"])("English appears at 18:00 on %s", (date) => {
  expect(
    childrenOn(kids, date, null)[0]
      ?.clubs.filter((c) => c.title === "Английский")
      .map((c) => c.start),
  ).toEqual(["18:00"]);
});
it("school remains 09:00–16:45 with other clubs retained", () => {
  const monday = childrenOn(kids, "2026-11-30", null)[0];
  expect(monday?.school).toEqual({ start: "09:00", end: "16:45" });
  expect(monday?.clubs.map((c) => [c.title, c.start])).toEqual([
    ["Акроданс", "17:30"],
    ["ММА", "18:30"],
  ]);
});
it("pauses school-linked activities and legacy swimming on school holidays", () => {
  const schedule = kidsSchema.parse({
    children: [
      {
        name: "Ребёнок",
        lessons: { tue: [{ title: "Математика" }] },
        kit: { swim: ["tue"] },
        clubs: [
          { day: "tue", title: "Taktikum", start: "09:00", pauseOnSchoolHoliday: true },
          { day: "tue", title: "Независимый кружок", start: "18:00" },
        ],
      },
    ],
  });
  const regular = childrenOn(schedule, "2026-12-01", null)[0];
  expect(regular?.lessons.map((l) => l.title)).toEqual(["Математика", "Плавание"]);
  expect(regular?.clubs.map((c) => c.title)).toEqual(["Taktikum", "Независимый кружок"]);
  const holiday = childrenOn(schedule, "2026-12-08", "Школьный выходной")[0];
  expect(holiday?.lessons).toEqual([]);
  expect(holiday?.clubs.map((c) => c.title)).toEqual(["Независимый кружок"]);
});
