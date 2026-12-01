import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { DayEvent } from "@/lib/event-kind";

const mocks = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock("@/components/mb/quick-add", () => ({ useQuickAdd: () => ({ open: mocks.open }) }));
vi.mock("@/components/mb/task-row", () => ({ demoToast: vi.fn() }));
import { EventCard } from "@/components/mb/event-card";

afterEach(() => { cleanup(); mocks.open.mockReset(); });
const event: DayEvent = { key: "local:card-check", localId: "card-check", title: "Занятие Альберта по программированию", date: "2026-11-29", start: "17:00", source: "local" };

it("opens the original event for editing from the card", () => {
  render(<EventCard e={event} featured />);
  fireEvent.click(screen.getByRole("button", { name: /изменить/ }));
  expect(mocks.open).toHaveBeenCalledExactlyOnceWith({ kind: "event", id: "card-check" });
});

it("keeps Google events read-only", () => {
  render(<EventCard e={{ ...event, source: "google" }} />);
  fireEvent.click(screen.getByTestId("event-card"));
  expect(mocks.open).not.toHaveBeenCalled();
  expect(screen.queryByRole("button")).toBeNull();
});