// Turns an untrusted Gmail payload into plain text. HTML is never rendered: tags, scripts,
// styles, images and tracking pixels are dropped, so nothing loads from the message.
type Part = { mimeType?: string; filename?: string; body?: { data?: string }; parts?: Part[] };

export function b64url(data: string) {
  const s = data.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function htmlToText(html: string) {
  return html
    .replace(/<(script|style|head|noscript|template|svg|iframe|object)[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6])\b[^>]*>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "• ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") { const n = e[1]?.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""; }
      return ENT[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function find(p: Part | undefined, type: string): string | null {
  if (!p) return null;
  if (p.mimeType === type && !p.filename && p.body?.data) return b64url(p.body.data);
  for (const c of p.parts ?? []) { const r = find(c, type); if (r !== null) return r; }
  return null;
}

export const MAX_BODY = 20000;
/** Prefers text/plain; falls back to stripped HTML. Control characters removed, length capped. */
export function messageText(payload: Part | undefined) {
  const plain = find(payload, "text/plain");
  const text = plain ?? (() => { const h = find(payload, "text/html"); return h === null ? "" : htmlToText(h); })();
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, MAX_BODY);
}
