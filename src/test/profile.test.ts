import { expect, it } from "vitest";
import { fixedProfile } from "@/lib/profile";
it("keeps Elena permanently while preserving unrelated settings", () => {
  expect(fixedProfile({ name: "Другой", city: "Барселона", demo: false })).toEqual({ name: "Елена", city: "Барселона", demo: false });
});
it("keeps Barcelona regardless of old saved city", () => {
  expect(fixedProfile({ name: "Елена", city: "Мадрид" }).city).toBe("Барселона");
});