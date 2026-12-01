import { describe, expect, it } from "vitest";
import { eventKind, mergeEvents, type DayEvent } from "@/lib/event-kind";

describe("eventKind", () => {
  it("programming class is study", () => expect(eventKind("Занятие Альберта по программированию")).toBe("study"));
  it("coffee is meeting", () => expect(eventKind("Кофе с Анной")).toBe("meeting"));
  it("unknown is other", () => expect(eventKind("Забрать посылку")).toBe("other"));
});

describe("mergeEvents", () => {
  const l: DayEvent = { key: "l1", title: "Урок", date: "2026-11-29", start: "17:00", source: "local" };
  it("drops a Google duplicate of a local event", () => {
    expect(mergeEvents([l], [{ ...l, key: "g1", title: " урок ", source: "google" }])).toHaveLength(1);
  });
  it("keeps distinct events sorted by time", () => {
    const r = mergeEvents([l], [{ key: "g2", title: "Встреча", date: "2026-11-29", start: "09:00", source: "google" }]);
    expect(r.map((e) => e.key)).toEqual(["g2", "l1"]);
  });
});
