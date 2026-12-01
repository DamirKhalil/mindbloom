import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ upsert: vi.fn(), remove: vi.fn(), success: vi.fn() }));
vi.mock("@/lib/store", () => ({
  newId: () => "stable-entry",
  useData: () => ({ notes: [], tasks: [], events: [{ id: "original-event", title: "Занятие Альберта по программированию", date: "2026-11-29", start: "17:00" }] }),
  upsert: mocks.upsert, remove: mocks.remove,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success } }));
import { QuickAddProvider, useQuickAdd } from "@/components/mb/quick-add";
function Opener() { const { open } = useQuickAdd(); return <button onClick={() => open({ kind: "event", id: "original-event" })}>Edit fixture</button>; }
beforeEach(() => { vi.clearAllMocks(); mocks.upsert.mockResolvedValue(true); mocks.remove.mockResolvedValue(true); render(<QuickAddProvider><Opener /></QuickAddProvider>); });
afterEach(cleanup);
it("retains exact original fields and restores keyboard focus on close", async () => {
  const opener = screen.getByRole("button", { name: "Edit fixture" }); opener.focus(); fireEvent.click(opener);
  expect(screen.getByLabelText("Дата")).toHaveValue("2026-11-29");
  expect(screen.getByLabelText("Начало")).toHaveValue("17:00");
  expect(screen.getByLabelText("Конец")).toHaveValue("");
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(opener).toHaveFocus());
});
it("disables duplicate submits and leaves a rejected edit open for retry", async () => {
  let rejectWrite: ((value: boolean) => void) | null = null;
  mocks.upsert.mockImplementationOnce(() => new Promise<boolean>(resolve => { rejectWrite = resolve; }));
  fireEvent.click(screen.getByRole("button", { name: "Edit fixture" }));
  fireEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  expect(screen.getByRole("button", { name: "Сохраняю…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Удалить" })).toBeDisabled();
  await act(async () => { if (rejectWrite) rejectWrite(false); });
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(mocks.success).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Название")).toHaveValue("Занятие Альберта по программированию");
  fireEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  await waitFor(() => expect(mocks.success).toHaveBeenCalledOnce());
  expect(mocks.upsert.mock.calls.map(call => (call[1] as { id: string }).id)).toEqual(["original-event", "original-event"]);
});