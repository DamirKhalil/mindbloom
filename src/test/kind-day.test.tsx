import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Task } from "@/lib/store";

vi.mock("@/components/mb/quick-add", () => ({ useQuickAdd: () => ({ open: vi.fn() }) }));
vi.mock("@/lib/store", async () => {
  const actual = await vi.importActual<typeof import("@/lib/store")>("@/lib/store");
  return { ...actual, upsert: vi.fn() };
});

import { KindDayBoard } from "@/components/mb/kind-day";

afterEach(() => cleanup());

const tasks: Task[] = [
  { id: "t1", title: "16:00–16:30 Занятие по программированию", done: false, due: "2026-12-01", createdAt: 1 },
  { id: "t2", title: "Домашнее задание по школе", done: true, due: "2026-12-01", createdAt: 2 },
  { id: "t3", title: "Тренировка в бассейне", done: true, due: "2026-12-01", createdAt: 3 },
  { id: "t4", title: "Прогулка с семьёй", done: false, due: "2026-12-01", createdAt: 4 },
];

it("groups today’s tasks into kind cards with progress", () => {
  render(<KindDayBoard tasks={tasks} day="2026-12-01" today="2026-12-01" />);
  expect(screen.getByTestId("kind-day")).toBeTruthy();
  const kinds = screen.getAllByTestId("kind-group").map((n) => n.getAttribute("data-kind"));
  expect(kinds).toEqual(expect.arrayContaining(["study", "sport", "family"]));
  expect(screen.getByText("16:00 — 16:30")).toBeTruthy();
});

it("collapses a kind group when the header is pressed", () => {
  render(<KindDayBoard tasks={tasks} day="2026-12-01" today="2026-12-01" />);
  const study = screen.getAllByTestId("kind-group").find((n) => n.getAttribute("data-kind") === "study")!;
  expect(study.getAttribute("data-state")).toBe("open");
  fireEvent.click(screen.getByRole("button", { name: /Учёба/i }));
  expect(study.getAttribute("data-state")).toBe("closed");
});
