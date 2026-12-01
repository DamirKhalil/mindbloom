import { afterEach, describe, expect, it, vi } from "vitest";
import { speechSession, type Recognition, type SpeechResult, type SpeechState } from "@/lib/speech";

function setup() {
  const r: Recognition = {
    lang: "",
    continuous: false,
    interimResults: false,
    start: vi.fn(),
    stop: vi.fn(),
    abort: vi.fn(),
    onstart: null,
    onend: null,
    onerror: null,
    onresult: null,
  };
  const states: SpeechState[] = [];
  const text: string[] = [];
  const s = speechSession(
    r,
    (x) => states.push(x),
    (final) => text.push(final),
  );
  const result = (values: [string, boolean][]) =>
    r.onresult?.({
      resultIndex: 0,
      results: values.map(([transcript, isFinal]): SpeechResult => ({
        isFinal,
        0: { transcript },
      })),
    });
  return { r, s, states, text, result };
}
afterEach(() => vi.useRealTimers());
describe("speech lifecycle", () => {
  it("waits for native onstart before saying listening", () => {
    const { s, r, states } = setup();
    s.start();
    expect(states).toEqual(["starting"]);
    r.onstart?.();
    expect(states).toEqual(["starting", "listening"]);
    s.dispose();
  });
  it("deduplicates repeated final callbacks by result index, not by words", () => {
    const { s, result, text } = setup();
    s.start();
    result([["купить хлеб", true]]);
    result([["купить хлеб", true]]);
    expect(text.at(-1)).toBe("купить хлеб");
    result([
      ["купить хлеб", true],
      ["купить хлеб", true],
    ]);
    expect(text.at(-1)).toBe("купить хлеб купить хлеб");
    s.dispose();
  });
  it("stop waits for the late final result before save can read it", async () => {
    const { s, r, result, text } = setup();
    s.start();
    r.onstart?.();
    result([["проверить расписание", false]]);
    let done = false;
    const stop = s.stop().then(() => {
      done = true;
    });
    await Promise.resolve();
    expect(done).toBe(false);
    result([["проверить расписание", true]]);
    r.onend?.();
    await stop;
    expect(done).toBe(true);
    expect(text.at(-1)).toBe("проверить расписание");
  });
  it.each([
    ["not-allowed", "denied"],
    ["service-not-allowed", "unavailable"],
    ["network", "network"],
    ["no-speech", "no-speech"],
  ] as const)("%s preserves final text and exposes %s", async (error, expected) => {
    const { s, r, result, states, text } = setup();
    s.start();
    r.onstart?.();
    result([["черновик", true]]);
    r.onerror?.({ error });
    await s.stop();
    expect(states.at(-1)).toBe(expected);
    expect(text.at(-1)).toBe("черновик");
    result([["stale", true]]);
    expect(text.at(-1)).toBe("черновик");
  });
  it("times out when API exists but service never starts", async () => {
    vi.useFakeTimers();
    const { s, states } = setup();
    s.start();
    await vi.advanceTimersByTimeAsync(8_000);
    expect(states.at(-1)).toBe("timeout");
    await s.stop();
  });
  it("stop timeout preserves known text without hanging save", async () => {
    vi.useFakeTimers();
    const { s, r, result, text, states } = setup();
    s.start();
    r.onstart?.();
    result([["мысль", true]]);
    const end = s.stop();
    await vi.advanceTimersByTimeAsync(4_000);
    await end;
    expect(text.at(-1)).toBe("мысль");
    expect(states.at(-1)).toBe("timeout");
  });
  it("disposal blocks old callbacks", () => {
    const { s, r, text } = setup();
    s.start();
    const cb = r.onresult;
    s.dispose();
    cb?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "old account" } }] });
    expect(text).toEqual([]);
  });
});
