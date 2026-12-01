/** Title from the first sentence/line of dictated text (max 60 chars, cut at a word). Pure; tested. */
export function deriveNote(text: string, title?: string): { title: string; body: string } {
  const body = text.trim();
  const t = (title ?? "").trim();
  if (t) return { title: t.slice(0, 120), body };
  const first = (body.split(/\n|(?<=[.!?…])\s/)[0] ?? "").trim().replace(/[.!?…]+$/, "");
  if (first.length <= 60) return { title: first || "Заметка", body };
  const cut = first.slice(0, 60);
  return { title: `${cut.slice(0, cut.lastIndexOf(" ") > 20 ? cut.lastIndexOf(" ") : 60)}…`, body };
}
