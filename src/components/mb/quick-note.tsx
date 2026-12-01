import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Mic, Square, PencilLine } from "lucide-react";
import { deriveNote } from "@/lib/note-title";
import { newId, upsert } from "@/lib/store";
import { speechCtor, speechSession, type SpeechState } from "@/lib/speech";
import { Peeker } from "./peeker";

const MESSAGES: Partial<Record<SpeechState, string>> = {
  starting: "Подключаю микрофон…",
  listening: "Слушаю…",
  stopping: "Завершаю распознавание…",
  denied:
    "Микрофон недоступен. Откройте MindBloom в Safari или Chrome и разрешите микрофон — или используйте микрофон клавиатуры в поле ниже.",
  unavailable:
    "Этот браузер не может расшифровать речь. Откройте MindBloom в Safari или Chrome — или нажмите в поле и используйте микрофон клавиатуры.",
  network:
    "Сервис распознавания не отвечает. Проверьте интернет, повторите в Safari или Chrome — или используйте микрофон клавиатуры. Текст сохранён в поле.",
  timeout:
    "Распознавание не завершилось вовремя. Проверьте текст и повторите в Safari или Chrome — или используйте микрофон клавиатуры.",
  "no-speech": "Речь не распознана. Попробуйте ещё раз или используйте микрофон клавиатуры.",
  error:
    "Распознавание прервалось. Текст остался в поле. Попробуйте в Safari или Chrome либо используйте микрофон клавиатуры.",
};

export function QuickNote() {
  const [text, setText] = useState("");
  const latest = useRef("");
  const [interim, setInterim] = useState("");
  const [mic, setMic] = useState<SpeechState>("idle");
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const session = useRef<ReturnType<typeof speechSession> | null>(null);
  const [noteId, setNoteId] = useState(() => newId());
  const input = useRef<HTMLTextAreaElement>(null);
  const active = mic === "starting" || mic === "listening" || mic === "stopping";
  function change(t: string) {
    latest.current = t;
    setText(t);
  }
  useEffect(() => {
    if (!speechCtor()) setMic("unavailable");
    return () => session.current?.dispose();
  }, []);

  function start() {
    if (busy || active) return;
    const C = speechCtor();
    if (!C) {
      setMic("unavailable");
      setTyping(true);
      return;
    }
    session.current?.dispose();
    const base = latest.current.trimEnd();
    setError("");
    setTyping(true);
    try {
      session.current = speechSession(new C(), setMic, (final, partial) => {
        change(`${base}${base && final ? " " : ""}${final}`);
        setInterim(partial);
      });
      session.current.start();
    } catch {
      setMic("unavailable");
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    // stop() resolves after the final onresult/onend, not immediately after calling native stop().
    if (session.current) await session.current.stop();
    const body = latest.current;
    if (!body.trim()) {
      setError("Сначала расскажите мысль или напишите текст.");
      setBusy(false);
      return;
    }
    const n = deriveNote(body);
    const ok = await upsert("notes", { id: noteId, ...n, pinned: false, updatedAt: Date.now() });
    setBusy(false);
    if (!ok) {
      setError("Не сохранилось — нет связи. Текст остался здесь, повторите сохранение.");
      return;
    }
    session.current?.dispose();
    session.current = null;
    setNoteId(newId());
    change("");
    setInterim("");
    setTyping(false);
    toast.success("Заметка сохранена");
  }
  return (
    <form onSubmit={save} aria-labelledby="qn-title" className="notebook-composer mb-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="qn-title" className="text-[22px] font-bold">
          Новая мысль
        </h2>
        <Peeker
          shape="wedge"
          color="var(--chartreuse)"
          eyes="lidded"
          className="h-12 w-12 shrink-0"
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {active ? (
          <button
            type="button"
            disabled={mic === "stopping" || busy}
            onClick={() => void session.current?.stop()}
            className="mb-btn mb-btn-sm mb-btn-primary"
          >
            <Square className="h-4 w-4" />
            Остановить
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={start}
            className="mb-btn mb-btn-sm mb-btn-primary"
          >
            <Mic className="h-4 w-4" />
            Надиктовать заметку
          </button>
        )}
        <button
          type="button"
          disabled={active || busy}
          onClick={() => {
            setTyping(true);
            requestAnimationFrame(() => input.current?.focus());
          }}
          className="mb-btn mb-btn-sm mb-btn-light"
        >
          <PencilLine className="h-4 w-4" />
          Написать
        </button>
      </div>
      {MESSAGES[mic] && (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 max-w-prose text-[15px] text-muted-foreground"
        >
          {MESSAGES[mic]}
        </p>
      )}
      {(typing || text || mic !== "idle") && (
        <div className="mt-4 grid gap-3">
          <label className="grid gap-2 text-[15px] font-semibold">
            Расскажите мысль
            <textarea
              aria-label="Расскажите мысль"
              ref={input}
              value={text}
              disabled={active || busy}
              onChange={(e) => change(e.target.value)}
              rows={3}
              className="mb-input font-normal"
            />
          </label>
          {interim && <p className="text-[15px] italic text-muted-foreground">{interim}</p>}
          <button
            type="submit"
            disabled={busy || mic === "stopping"}
            className="mb-btn mb-btn-sm mb-btn-primary justify-self-start"
          >
            {busy ? "Сохраняю…" : "Сохранить заметку"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[15px] font-semibold text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
