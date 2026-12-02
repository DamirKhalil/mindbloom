import { describe, expect, it } from "vitest";
import { holidayBadge, holidayBadgeParts, themeForTitle, SPAIN_HOLIDAYS } from "@/lib/spain-holidays";

describe("spain holidays catalog", () => {
  it("includes the four mockup pillars first", () => {
    const year = SPAIN_HOLIDAYS.filter((h) => h.kind === "year");
    expect(year[0]?.theme).toBe("diada");
    expect(year[1]?.theme).toBe("espana");
    expect(year[2]?.theme).toBe("navidad");
    expect(year[3]?.theme).toBe("ano");
  });

  it("formats date badges in Russian uppercase", () => {
    expect(holidayBadge("2026-09-11")).toBe("11 СЕНТЯБРЯ");
    expect(holidayBadgeParts("2026-09-11")).toEqual({ day: "11", month: "СЕНТЯБРЯ" });
    expect(holidayBadge("2026-12-21", "2027-01-07")).toMatch(/21/);
  });

  it("maps titles to poster themes", () => {
    expect(themeForTitle("Национальный день Каталонии")).toBe("diada");
    expect(themeForTitle("Navidad")).toBe("navidad");
    expect(themeForTitle("Sant Joan")).toBe("joan");
  });
});
