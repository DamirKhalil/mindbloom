import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getConnections, getSyncedEvents, syncRange } from "@/lib/cloud.functions";
import { mergeEvents, type DayEvent } from "@/lib/event-kind";
import { useView } from "@/lib/store";

const hm = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso)) : undefined;

/** One source of events for home and calendar: local (+demo) and synced Google rows, deduped. */
export function useEvents(from: string, to: string, accountFilter: string | null = null) {
  const v = useView();
  const fetchEv = useServerFn(getSyncedEvents);
  const fetchConn = useServerFn(getConnections);
  const conn = useQuery({ queryKey: ["connections"], queryFn: () => fetchConn() });
  const calConnected = !!conn.data?.status.some((c) => c.connector_id === "google_calendar" && c.status === "connected");
  const calendarStatus = conn.data?.status.find((c) => c.connector_id === "google_calendar");
  const connectionError = conn.isError ? "Не удалось проверить подключение Google. Записи вашего аккаунта доступны." : calendarStatus?.status === "error" || calendarStatus?.status === "reconnect" ? calendarStatus.error ?? "Google Календарь требует повторного подключения в настройках." : null;
  const q = useQuery({ queryKey: ["synced-events", from, to], queryFn: () => fetchEv({ data: { from, to } }), enabled: calConnected });
  const qc = useQueryClient();
  const doSync = useServerFn(syncRange);
  const load = useMutation({
    mutationFn: () => doSync({ data: { from, to } }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["synced-events", from, to] }),
  });
  const tried = useRef<string>("");
  const needs = calConnected && q.data && !q.data.covered && !q.data.error;
  useEffect(() => {
    if (needs && tried.current !== from + to && !load.isPending) { tried.current = from + to; load.mutate(); }
  }, [needs, from, to, load]);
  const loadErr = load.data && !load.data.ok ? load.data.error : load.isError ? "Не удалось загрузить события Google за этот период" : null;
  const local: DayEvent[] = v.events
    .filter((e) => e.date >= from && e.date <= to)
    .map((e) => ({ key: e.id, localId: e.id, title: e.title, date: e.date, start: e.start, end: e.end, place: e.place, source: e.demo ? "demo" : "local" }));
  const google: DayEvent[] = (q.data?.events ?? []).filter((e) => !accountFilter || e.account_id === accountFilter).map((e) => ({
    key: `g:${e.account_id}:${e.calendar_id}:${e.event_id}`,
    account: e.account || undefined,
    accountIds: [e.account_id],
    title: e.summary || "Без названия",
    date: e.day_key,
    start: e.all_day ? undefined : hm(e.start_at),
    end: e.all_day ? undefined : hm(e.end_at),
    place: e.location ?? undefined,
    source: "google",
  }));
  const accounts = (conn.data?.accounts ?? []).map((a) => ({ id: a.id, label: a.label }));
  return { accounts, events: mergeEvents(local, google), calConnected, connectionLoading: conn.isPending, clientReady: conn.data?.clientReady.google_calendar ?? false, error: connectionError ?? q.data?.error ?? loadErr ?? (q.isError ? "Не удалось загрузить события Google" : null), loading: (q.isLoading || load.isPending) && calConnected, notLoaded: !!(calConnected && q.data && !q.data.covered), retry: () => { if (conn.isError || !calConnected) void conn.refetch(); else if (q.isError || q.data?.error) void q.refetch(); else load.mutate(); } };
}
