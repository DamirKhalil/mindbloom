import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

// Plain link to ChatGPT. Nothing is sent: no personal data or tokens in the URL, no auto-save.
const EXAMPLES = {
  event: "Помоги оформить событие: [название], [дата], начало [время]. Окончание и место укажи только если я их назову. Верни текст для копирования в MindBloom.",
  note: "Запиши заметку коротко и списком, чтобы я могла скопировать её: [что надиктовать].",
} as const;

export function ChatGptDictate({ kind }: { kind: "event" | "note" }) {
  const example = EXAMPLES[kind];
  async function copy() {
    try {
      await navigator.clipboard.writeText(example);
      toast.success("Пример скопирован");
    } catch {
      toast.error("Не удалось скопировать — выделите текст вручную");
    }
  }
  return (
    <section aria-labelledby={`gpt-${kind}`} className="mb-4 min-w-0 border-y border-line py-4 text-ink">
      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="min-w-0"><h2 id={`gpt-${kind}`} className="text-[17px] font-bold">Надиктовать в ChatGPT</h2><p className="text-[14px] text-muted-foreground">Отдельная вкладка · без автоматической записи</p></div>
        <Button asChild className="mb-btn mb-btn-sm mb-btn-primary h-auto max-w-full whitespace-normal shadow-none">
        <a href="https://chatgpt.com" target="_blank" rel="noopener noreferrer">
          Открыть <ExternalLink aria-hidden="true" />
          <span className="sr-only">(откроется в новой вкладке)</span>
        </a>
        </Button>
      </div>
      <details className="mt-2 min-w-0 text-[14px]">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Пример команды и связь с кабинетом</summary>
        <p className="max-w-prose text-muted-foreground">Эта ссылка не передаёт данные и не сохраняет записи. Готовый текст можно скопировать сюда. Прямой доступ к заметкам и событиям требует отдельного подключения MindBloom в ChatGPT и вашего разрешения; ссылка сама его не подключает. Диктовка в браузере доступна не на всех устройствах.</p>
      <div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <p className="min-w-0 break-words text-[15px]" data-testid={`gpt-example-${kind}`}>{example}</p>
        <Button variant="secondary" type="button" className="mb-btn mb-btn-sm h-auto whitespace-normal shadow-none" onClick={copy}>
          <Copy aria-hidden="true" /> Скопировать
        </Button>
      </div>
      </details>
    </section>
  );
}
