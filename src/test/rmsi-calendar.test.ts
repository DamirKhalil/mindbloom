import { describe, expect, it } from "vitest";
import { childrenOn, kidsSchema } from "@/lib/kids";
import { monthDayKeys, rmsiNoSchool } from "@/lib/rmsi-calendar";

describe("RMSI 2026–2027", () => {
  it("marks Diada, Mercè and Hispanidad", () => {
    expect(rmsiNoSchool("2026-09-11")?.mark).toBe("local");
    expect(rmsiNoSchool("2026-09-24")?.title).toMatch(/Mercè/);
    expect(rmsiNoSchool("2026-10-12")?.mark).toBe("festivo");
  });

  it("covers Christmas and Easter spans from Catalonia calendar", () => {
    expect(rmsiNoSchool("2026-12-22")).toBeTruthy();
    expect(rmsiNoSchool("2027-01-07")).toBeTruthy();
    expect(rmsiNoSchool("2027-03-20")).toBeTruthy();
    expect(rmsiNoSchool("2027-03-29")).toBeTruthy();
    expect(rmsiNoSchool("2027-03-26")?.mark).toBe("festivo");
  });

  it("hides lessons but keeps clubs on RMSI off days", () => {
    const kids = kidsSchema.parse({
      children: [
        {
          name: "Лаура",
          lessons: { fri: [{ title: "Чтение" }] },
          clubs: [{ day: "fri", start: "18:00", title: "Плавание" }],
        },
      ],
    });
    // 2027-01-01 is Friday and a holiday
    const [laura] = childrenOn(kids, "2027-01-01", rmsiNoSchool("2027-01-01")!.title);
    expect(laura!.lessons).toHaveLength(0);
    expect(laura!.clubs).toHaveLength(1);
    expect(laura!.holiday).toMatch(/Año Nuevo|Navidad|Vacaciones/);
  });

  it("builds Monday-first September 2026 grid", () => {
    const cells = monthDayKeys(2026, 9);
    expect(cells[0]).toBeNull(); // Mon empty — Sep 1 is Tuesday
    expect(cells[1]).toBe("2026-09-01");
  });
});
