import { expect, it } from "vitest";
import { parseEventDraft } from "@/lib/event-draft";
const A = [{ id: "e", label: "Елена" }, { id: "d", label: "Дамир" }];
const T = "2026-11-29"; // Sunday

it("routes 'добавь Дамиру…' to Damir with a reviewed draft", () => {
  expect(parseEventDraft("Добавь Дамиру стоматолог завтра с 10 до 11", T, A)).toMatchObject({ accountId: "d", title: "Стоматолог", date: "2026-11-30", start: "10:00", end: "11:00", missing: [] });
});
it("never picks an account the text does not name", () => {
  const r = parseEventDraft("встреча с учителем 3 декабря в 17:30", T, A);
  expect(r).toMatchObject({ accountId: null, date: "2026-12-03", start: "17:30", end: null });
  expect(r.missing).toEqual(expect.arrayContaining(["account", "end"]));
});
it("does not choose when two names are mentioned", () => {
  expect(parseEventDraft("Елене и Дамиру ужин в пятницу в 8 вечера", T, A)).toMatchObject({ accountId: null, accountHint: "несколько имён", date: "2026-12-04", start: "20:00" });
});
it("reports unknown date instead of inventing one", () => {
  const r = parseEventDraft("для Елены йога", T, A);
  expect(r).toMatchObject({ accountId: "e", title: "Йога", date: null });
  expect(r.missing).toContain("date");
});
