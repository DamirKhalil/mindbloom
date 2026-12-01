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
  {
    id: "t1",
    title: "Встреча с мисс Фило",
    done: false,
    due: "2026-12-01",
    start: "16:00",
    end: "16:30",
    place: "Школа · Альберт",
    remind: true,
    createdAt: 1,
  },
  {
    id: "t2",
    title: "Домашнее задание",
    done: true,
    due: "2026-12-01",
    start: "17:00",
    end: "17:40",
    place: "Дома · Альберт",
    createdAt: 2,
  },
  {
    id: "t3",
    title: "Бассейн",
    done: true,
    due: "2026-12-01",
    start: "18:00",
    end: "19:00",
    place: "Спорткомплекс · тренировка",
    createdAt: 3,
  },
  {
    id: "t4",
    title: "Семейный ужин",
    done: false,
    due: "2026-12-01",
    start: "20:00",
    end: "21:00",
    place: "Дома",
    createdAt: 4,
  },
];

it("renders the reference task board structure", () => {
  render(<KindDayBoard tasks={tasks} day="2026-12-01" today="2026-12-01" />);
  expect(screen.getByTestId("kind-day")).toBeTruthy();
  const kinds = screen.getAllByTestId("kind-group").map((n) => n.getAttribute("data-kind"));
  expect(kinds).toEqual(["study", "sport", "family"]);
  expect(screen.getByText("16:00 — 16:30")).toBeTruthy();
  expect(screen.getByText("Школа · Альберт")).toBeTruthy();
  expect(screen.getByText("50%")).toBeTruthy();
  expect(screen.getByText("100%")).toBeTruthy();
  expect(screen.getByText("0%")).toBeTruthy();
});

it("collapses a kind group when the header is pressed", () => {
  render(<KindDayBoard tasks={tasks} day="2026-12-01" today="2026-12-01" />);
  const study = screen.getAllByTestId("kind-group").find((n) => n.getAttribute("data-kind") === "study")!;
  expect(study.getAttribute("data-state")).toBe("open");
  fireEvent.click(screen.getByRole("button", { name: /Учёба/i }));
  expect(study.getAttribute("data-state")).toBe("closed");
});
