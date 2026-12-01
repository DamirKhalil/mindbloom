import { expect, it } from "vitest";
import { htmlToText, messageText } from "@/lib/mail-text";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
it("strips scripts, styles, images and tracking from HTML", () => {
  const t = htmlToText(`<style>p{}</style><p>Привет &amp; <b>пока</b></p><script>alert(1)</script><img src="https://track/x.gif"><a href="https://evil">ссылка</a>`);
  expect(t).toBe("Привет & пока\nссылка");
  expect(t).not.toMatch(/alert|track|evil|</);
});
it("prefers the plain-text part and ignores attachments", () => {
  const payload = { mimeType: "multipart/alternative", parts: [{ mimeType: "text/html", body: { data: b64("<p>HTML</p>") } }, { mimeType: "text/plain", body: { data: b64("Обычный текст") } }, { mimeType: "text/plain", filename: "a.txt", body: { data: b64("вложение") } }] };
  expect(messageText(payload)).toBe("Обычный текст");
});
it("falls back to sanitized HTML", () => {
  expect(messageText({ mimeType: "text/html", body: { data: b64("<div>Счёт<br>до 5-го</div>") } })).toBe("Счёт\nдо 5-го");
});
