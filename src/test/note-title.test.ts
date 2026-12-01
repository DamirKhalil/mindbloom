import { describe, expect, it } from "vitest";
import { deriveNote } from "@/lib/note-title";
describe("deriveNote", () => {
  it("first sentence becomes the title", () => expect(deriveNote("Купить краски для Лауры. И ещё кисти.").title).toBe("Купить краски для Лауры"));
  it("explicit title wins", () => expect(deriveNote("текст", "Мой заголовок").title).toBe("Мой заголовок"));
  it("long first sentence is cut at a word with an ellipsis", () => {
    const t = deriveNote("Очень длинная мысль про то как организовать неделю детей и не забыть все кружки и форму").title;
    expect(t.length).toBeLessThanOrEqual(61);
    expect(t.endsWith("…")).toBe(true);
  });
});
