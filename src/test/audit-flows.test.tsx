import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ComponentType, ReactNode } from "react";

const mocks = vi.hoisted(() => ({ pages: {} as Record<string, ComponentType>, upsert: vi.fn(), success: vi.fn(), error: vi.fn(), getConnections: vi.fn(), getSynced: vi.fn(), syncNow: vi.fn(), prepareDay: vi.fn(), saveSettings: vi.fn(), saveCalendarSelection: vi.fn(), ids: 0 }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (options: { component: ComponentType }) => { mocks.pages[path] = options.component; return {}; },
  Link: ({ children }: { children: ReactNode }) => <a href="/calendar">{children}</a>,
  useNavigate: () => vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/store", () => ({ useView: () => ({ holidays: [] }), newId: () => `draft-${++mocks.ids}`, upsert: mocks.upsert, remove: vi.fn(), resetStore: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/cloud.functions", () => ({ getConnections: mocks.getConnections, getSynced: mocks.getSynced, syncNow: mocks.syncNow, prepareDay: mocks.prepareDay, saveSettings: mocks.saveSettings, saveCalendarSelection: mocks.saveCalendarSelection, addGoogleAccount: vi.fn(), getMessageBody: vi.fn(), startConnect: vi.fn(), completeConnect: vi.fn(), disconnect: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
import "@/routes/_authenticated/holidays";
import "@/routes/_authenticated/mail";
import { ConnectionsPanel } from "@/components/mb/connections";
import { GoogleMailList, GoogleToday } from "@/components/mb/google-data";

beforeEach(() => {
  vi.clearAllMocks(); mocks.ids = 0;
  mocks.upsert.mockResolvedValue(true);
  mocks.getConnections.mockResolvedValue({ settings: { daily_enabled: false, daily_time: "07:00" }, accounts: [ACC], calendars: [{ account_id: "a1", calendar_id: "primary", summary: "Личный", is_primary: true, access_role: "owner", selected: true }, { account_id: "a1", calendar_id: "other", summary: "Другой", is_primary: false, access_role: "reader", selected: false }], status: [], clientReady: { google_calendar: true, google_mail: true } });
  mocks.saveCalendarSelection.mockResolvedValue({ ok: true });
  mocks.getSynced.mockResolvedValue({ accounts: [], events: [], messages: [], brief: null, status: [] });
});
afterEach(cleanup);
const link = (connector: string, status = "connected") => ({ connector, status, error: null, email: "elena@example.com", lastSync: null, canWrite: false });
const ACC = { id: "a1", label: "Елена", expected_email: "elena@example.com", is_legacy: true, sort: 0, links: [link("google_mail"), link("google_calendar")] };
function mount(element: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}
function page(path: string) { const Component = mocks.pages[path]; if (!Component) throw new Error("Missing page"); return <Component />; }

it("holiday retry preserves its draft id and only acknowledges confirmed writes", async () => {
  mocks.upsert.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  mount(page("/_authenticated/holidays"));
  fireEvent.click(screen.getByRole("tab", { name: /Мои события/i }));
  fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Пауза школы" } });
  fireEvent.change(screen.getByLabelText("С"), { target: { value: "2026-12-01" } });
  fireEvent.click(screen.getByRole("button", { name: "Добавить" }));
  await screen.findByRole("alert");
  expect(mocks.success).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Название")).toHaveValue("Пауза школы");
  fireEvent.click(screen.getByRole("button", { name: "Добавить" }));
  await waitFor(() => expect(mocks.success).toHaveBeenCalledOnce());
  expect(mocks.upsert.mock.calls.map(call => (call[1] as { id: string }).id)).toEqual(["draft-1", "draft-1"]);
});

it("keeps the last calendar of an account selected and saves selection per account", async () => {
  mount(<ConnectionsPanel />);
  const primary = await screen.findByLabelText("Личный (основной)");
  expect(primary).toBeChecked(); expect(primary).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Другой"));
  await waitFor(() => expect(mocks.saveCalendarSelection).toHaveBeenCalledWith({ data: { accountId: "a1", calendarIds: ["primary", "other"] } }));
});

it("mail query failure is not presented as a disconnected account", async () => {
  mocks.getSynced.mockRejectedValue(new Error("offline"));
  mount(page("/_authenticated/mail"));
  await screen.findByText(/Не удалось загрузить письма/);
  expect(screen.queryByRole("heading", { name: "Почта пока не подключена" })).toBeNull();
});

it.each(["mail", "brief"])("reports %s transport failures without a false success", async kind => {
  mocks.getSynced.mockResolvedValue({ accounts: [ACC], events: [], messages: [], brief: null, status: [{ connector_id: "google_mail", status: "connected", error: null, last_sync_at: null }] });
  mocks.syncNow.mockRejectedValue(new Error("offline")); mocks.prepareDay.mockRejectedValue(new Error("offline"));
  mount(kind === "mail" ? <GoogleMailList /> : <GoogleToday />);
  fireEvent.click(await screen.findByRole("button", { name: kind === "mail" ? "Обновить сейчас" : "Подготовить мой день" }));
  await waitFor(() => expect(mocks.error).toHaveBeenCalledOnce());
  expect(mocks.success).not.toHaveBeenCalled();
});