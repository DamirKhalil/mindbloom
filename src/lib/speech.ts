// SpeechRecognition is optional even when the API exists (embedded webviews may block its service).
export type SpeechState =
  | "idle"
  | "starting"
  | "listening"
  | "stopping"
  | "denied"
  | "unavailable"
  | "network"
  | "timeout"
  | "no-speech"
  | "error";
export type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
export type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
export type RecognitionCtor = new () => Recognition;
export function speechCtor(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** One recognition session; final results indexed to avoid duplicate callbacks. Stop waits for onend. */
export function speechSession(
  r: Recognition,
  onState: (s: SpeechState) => void,
  onText: (final: string, interim: string) => void,
) {
  let active = true;
  let stopping = false;
  let failed = false;
  let final = "";
  const results = new Map<number, string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let resolveEnd: () => void = () => {};
  const ended = new Promise<void>((resolve) => {
    resolveEnd = resolve;
  });
  function finish() {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    onText(final, "");
    if (!failed) onState("idle");
    resolveEnd();
  }
  function fail(s: SpeechState) {
    if (!active) return;
    failed = true;
    onState(s);
    finish();
    r.abort();
  }
  function deadline(ms: number, s: SpeechState) {
    clearTimeout(timer);
    timer = setTimeout(() => fail(s), ms);
  }
  r.lang = "ru-RU";
  r.continuous = true;
  r.interimResults = true;
  r.onstart = () => {
    if (!active || stopping) return;
    onState("listening");
    deadline(120_000, "timeout");
  };
  r.onresult = (e) => {
    if (!active) return;
    let interim = "";
    for (let i = 0; i < e.results.length; i++) {
      const res = e.results[i];
      if (!res) continue;
      if (res.isFinal) results.set(i, res[0].transcript.trim());
      else interim += `${res[0].transcript} `;
    }
    final = [...results.entries()]
      .sort(([a], [b]) => a - b)
      .map(([, s]) => s)
      .filter(Boolean)
      .join(" ");
    onText(final, interim.trim());
  };
  r.onerror = (e) =>
    fail(
      e.error === "not-allowed"
        ? "denied"
        : e.error === "service-not-allowed" || e.error === "language-not-supported"
          ? "unavailable"
          : e.error === "network"
            ? "network"
            : e.error === "no-speech"
              ? "no-speech"
              : "error",
    );
  r.onend = finish;
  return {
    start() {
      onState("starting");
      deadline(8_000, "timeout");
      try {
        r.start();
      } catch {
        fail("unavailable");
      }
    },
    async stop() {
      if (active && !stopping) {
        stopping = true;
        onState("stopping");
        deadline(4_000, "timeout");
        try {
          r.stop();
        } catch {
          fail("error");
        }
      }
      await ended;
    },
    dispose() {
      active = false;
      clearTimeout(timer);
      r.onstart = null;
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      r.abort();
      resolveEnd();
    },
  };
}
