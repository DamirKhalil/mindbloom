import { describe, expect, it } from "vitest";
import { eventKind } from "@/lib/event-kind";
import {
  groupTasksByCategory,
  taskSubtitle,
  taskTimeRange,
  tasksCountLabel,
} from "@/lib/task-category";
import type { Task } from "@/lib/store";

const task = (title: string, extra: Partial<Task> = {}): Task => ({
  id: title,
  title,
  done: false,
  createdAt: 1,
  ...extra,
});

describe("task categorization", () => {
  it("groups study / sport / family like the mockup", () => {
    const groups = groupTasksByCategory([
      task("Встреча с мисс Фило", { due: "2026-12-01" }),
      task("Swimming • Альберт — взять всё для бассейна", { due: "2026-12-01" }),
      task("Забрать Альберта из школы", { due: "2026-12-01" }),
      task("Купить хлеб", { done: true }),
    ]);
    expect(groups.map((g) => g.theme.id)).toEqual(["study", "sport", "family", "other"]);
    expect(groups.find((g) => g.theme.id === "study")?.percent).toBe(0);
  });

  it("family logistics beat bare school keyword", () => {
    expect(eventKind("Забрать Альберта из школы")).toBe("family");
    expect(eventKind("⚠️ ВАЖНО: отвезти Лауру в центр рядом со школой")).toBe("family");
    expect(eventKind("Занятие Альберта по программированию")).toBe("study");
  });

  it("formats Russian task counts", () => {
    expect(tasksCountLabel(1)).toBe("1 задача");
    expect(tasksCountLabel(2)).toBe("2 задачи");
    expect(tasksCountLabel(5)).toBe("5 задач");
  });

  it("reads subtitle and calendar time when titles match", () => {
    expect(taskSubtitle("Swimming • Альберт — взять всё")).toMatch(/Альберт/);
    expect(
      taskTimeRange(task("Урок", { due: "2026-12-01" }), [
        { title: "Урок", date: "2026-12-01", start: "16:00", end: "16:30" },
      ]),
    ).toBe("16:00 – 16:30");
  });
});
