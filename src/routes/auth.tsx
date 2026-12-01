import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { SproutFace } from "@/components/mb/sprout";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { openAuthPopup, signInWithSocial } from "@/lib/social-auth";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Вход", "Вход в личный кабинет MindBloom."),
  validateSearch: (s: Record<string, unknown>): { next?: string } =>
    typeof s["next"] === "string" ? { next: oauthReturnPath(s["next"]) } : {},
  component: AuthPage,
});

function AuthPage() {
  const next = Route.useSearch().next ?? "/";
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [googleWait, setGoogleWait] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) window.location.replace(next);
    });
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_IN" && s) window.location.replace(next);
    });
    return () => data.subscription.unsubscribe();
  }, [next]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            // Always return to this host (apps.grok.bot when published here).
            options: { emailRedirectTo: new URL(next, window.location.origin).href },
          });
    setBusy(false);
    if (r.error)
      return void toast.error(
        mode === "in" ? "Не получилось войти: проверьте почту и пароль" : r.error.message,
      );
    if (mode === "up" && !r.data.session) setSent(true);
    if (r.data.session) window.location.replace(next);
  }

  async function social(p: "google" | "lovable") {
    // Open the blank window in this click turn — iOS Safari drops opener if we await first.
    const popup = openAuthPopup();
    if (!popup) {
      toast.error(
        "Разрешите всплывающие окна для MindBloom и нажмите Google ещё раз. Или войдите по почте ниже.",
      );
      return;
    }
    setGoogleWait(true);
    toast.message("Завершите вход в окне Google, затем вернитесь сюда — кабинет откроется сам.");
    const r = await signInWithSocial(p, next, popup);
    setGoogleWait(false);
    if (r.error) {
      toast.error(
        r.error.message?.trim()
          ? `Вход не удался: ${r.error.message}`
          : "Вход не удался, попробуйте ещё раз",
      );
      return;
    }
    if ("redirected" in r && r.redirected) return;
    window.location.replace(next);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="relative mb-6 h-40 overflow-hidden rounded-[32px] bg-chartreuse">
          <SproutFace className="absolute -right-6 -top-10 w-[52%]" />
          <p className="absolute bottom-5 left-6 text-[34px] font-extrabold text-ink">MindBloom</p>
        </div>
        <section className="mb-card bg-card p-6 md:p-7" aria-labelledby="auth-title">
          <h1 id="auth-title" className="text-[28px] font-extrabold">
            {mode === "in" ? "Вход в кабинет" : "Создать аккаунт"}
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {mode === "in"
              ? "День, календарь, почта и дела — в одном спокойном месте. Вход через Google откроет ваш аккаунт MindBloom."
              : "Создайте аккаунт по почте. Письмо с подтверждением придёт сразу после регистрации."}
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl bg-paper p-4">
              <p className="font-bold">Проверьте почту</p>
              <p className="mt-2 text-[15px] leading-relaxed">
                Мы отправили письмо на <span className="font-semibold break-all">{email}</span>.
                Откройте ссылку из письма, чтобы подтвердить адрес, и затем войдите.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-3">
                {googleWait && (
                  <p className="rounded-2xl bg-paper px-4 py-3 text-[14px] leading-relaxed">
                    Ждём Google… Не закрывайте эту вкладку MindBloom. Если открылась страница
                    «You can close this window» — закройте её и вернитесь сюда.
                  </p>
                )}
                <button
                  type="button"
                  disabled={googleWait}
                  onClick={() => social("google")}
                  className="mb-btn w-full border border-[#747775] bg-white text-[#1F1F1F]"
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Продолжить с Google
                </button>
              </div>

              <p className="mb-auth-divider">или по почте</p>

              <form onSubmit={submit} className="mb-auth-form">
                <div className="mb-field">
                  <label htmlFor="auth-email">Почта</label>
                  <input
                    id="auth-email"
                    className="mb-input"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    placeholder="name@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="mb-field">
                  <label htmlFor="auth-password">Пароль</label>
                  <input
                    id="auth-password"
                    className="mb-input"
                    type="password"
                    autoComplete={mode === "in" ? "current-password" : "new-password"}
                    minLength={8}
                    required
                    placeholder={mode === "up" ? "Не меньше 8 символов" : "Ваш пароль"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  {mode === "up" && (
                    <p className="mb-field-hint">Пароль нужен только для входа в MindBloom.</p>
                  )}
                </div>
                <button type="submit" disabled={busy} className="mb-btn mb-btn-primary mt-1 w-full">
                  {busy ? "Подождите…" : mode === "in" ? "Войти" : "Зарегистрироваться"}
                </button>
              </form>

              <button
                type="button"
                className="mt-5 text-[15px] font-bold underline underline-offset-4"
                onClick={() => {
                  setMode(mode === "in" ? "up" : "in");
                  setSent(false);
                }}
              >
                {mode === "in" ? "Нет аккаунта? Создать" : "Уже есть аккаунт? Войти"}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
