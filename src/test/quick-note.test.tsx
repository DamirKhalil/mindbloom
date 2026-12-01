import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Recognition, SpeechResult } from "@/lib/speech";
const mocks = vi.hoisted(() => ({ upsert: vi.fn(), success: vi.fn() }));
vi.mock("@/lib/store", () => ({ newId: () => "stable-note-id", upsert: mocks.upsert }));
vi.mock("sonner", () => ({ toast: { success: mocks.success } }));
import { QuickNote } from "@/components/mb/quick-note";

let rec: Recognition | null = null;
class FakeRecognition implements Recognition {
  lang = "";
  continuous = false;
  interimResults = false;
  onstart: Recognition["onstart"] = null;
  onresult: Recognition["onresult"] = null;
  onerror: Recognition["onerror"] = null;
  onend: Recognition["onend"] = null;
  constructor() {
    rec = this;
  }
  start() {}
  stop() {}
  abort() {}
}
beforeEach(() => {
  rec = null;
  mocks.upsert.mockReset().mockResolvedValue(true);
  mocks.success.mockReset();
  Object.assign(window, { SpeechRecognition: FakeRecognition });
});
afterEach(() => cleanup());
it("saves the late native final result exactly once, without a title field", async () => {
  render(<QuickNote />);
  fireEvent.click(screen.getByRole("button", { name: "Надиктовать заметку" }));
  expect(screen.getByRole("status")).toHaveTextContent("Подключаю");
  act(() => rec?.onstart?.());
  fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
  expect(mocks.upsert).not.toHaveBeenCalled();
  act(() => {
    const results: SpeechResult[] = [
      { isFinal: true, 0: { transcript: "Купить хлеб. Проверить расписание." } },
    ];
    rec?.onresult?.({ resultIndex: 0, results });
    rec?.onresult?.({ resultIndex: 0, results });
    rec?.onend?.();
  });
  await waitFor(() => expect(mocks.upsert).toHaveBeenCalledTimes(1));
  expect(mocks.upsert).toHaveBeenCalledWith(
    "notes",
    expect.objectContaining({ title: "Купить хлеб", body: "Купить хлеб. Проверить расписание." }),
  );
  expect(screen.queryByLabelText(/Заголовок/)).toBeNull();
});
it("failed save preserves typed text and retry uses the same id without false success", async () => {
  mocks.upsert.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  render(<QuickNote />);
  fireEvent.click(screen.getByRole("button", { name: "Написать" }));
  fireEvent.change(screen.getByLabelText("Расскажите мысль"), {
    target: { value: "Не потерять мысль" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
  await screen.findByRole("alert");
  expect(screen.getByLabelText("Расскажите мысль")).toHaveValue("Не потерять мысль");
  expect(mocks.success).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Сохранить заметку" }));
  await waitFor(() => expect(mocks.success).toHaveBeenCalledTimes(1));
  expect(mocks.upsert.mock.calls.map((c) => c[1].id)).toEqual(["stable-note-id", "stable-note-id"]);
});
it("service denial preserves prior typed content and offers editable fallback", () => {
  render(<QuickNote />);
  fireEvent.click(screen.getByRole("button", { name: "Написать" }));
  fireEvent.change(screen.getByLabelText("Расскажите мысль"), {
    target: { value: "Существующий черновик" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Надиктовать заметку" }));
  act(() => rec?.onerror?.({ error: "service-not-allowed" }));
  expect(screen.getByLabelText("Расскажите мысль")).toHaveValue("Существующий черновик");
  expect(screen.getByLabelText("Расскажите мысль")).not.toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent("Safari или Chrome");
});
