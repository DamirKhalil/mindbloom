import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";
import { SproutFace } from "@/components/mb/sprout";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { forwardOAuthSessionToApps } from "@/lib/oauth-apps-return";
import { onCursorAppsHost, signInWithSocial } from "@/lib/social-auth";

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
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const onApps = typeof window !== "undefined" && onCursorAppsHost();

  useEffect(() => {
    void forwardOAuthSessionToApps();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) window.location.replace(next);
    });
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_IN" && s) window.location.replace(next);
    });
    return () => data.subscription.unsubscribe();
  }, [next]);

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const r = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (r.error) {
        const msg = r.error.message || "";
        if (/not confirmed|не подтвержд/i.test(msg)) {
          toast.error("Почта ещё не подтверждена. Запросите код ниже или откройте ссылку из письма.");
          return;
        }
        toast.error("Не получилось войти: проверьте почту и пароль");
        return;
      }
      if (r.data.session) window.location.replace(next);
      return;
    }

    const r = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: new URL("/auth", window.location.origin).href },
    });
    setBusy(false);
    if (r.error) {
      toast.error(r.error.message || "Не удалось создать аккаунт");
      return;
    }
    if (r.data.session) {
      window.location.replace(next);
      return;
    }
    // Confirmation required — send a one-time code as well (link emails often fail/spam).
    const otpRes = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: new URL("/auth", window.location.origin).href },
    });
    if (otpRes.error) {
      toast.message("Аккаунт создан. Если письмо не пришло — запросите код входа ниже.");
    } else {
      toast.success("Отправили код на почту. Введите его ниже.");
    }
    setOtpSent(true);
  }

  async function sendCode() {
    if (!email.trim()) return void toast.error("Сначала укажите почту");
    setBusy(true);
    const r = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: new URL("/auth", window.location.origin).href,
      },
    });
    setBusy(false);
    if (r.error) {
      toast.error(r.error.message || "Не удалось отправить код. Проверьте адрес почты.");
      return;
    }
    setOtpSent(true);
    toast.success("Код отправлен. Проверьте почту и папку «Спам».");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otp.trim(),
      type: "email",
    });
    setBusy(false);
    if (r.error) {
      toast.error(r.error.message || "Неверный или просроченный код");
      return;
    }
    if (r.data.session) window.location.replace(next);
  }

  async function socialGoogle() {
    setBusy(true);
    const r = await signInWithSocial("google", next);
    setBusy(false);
    if (r.error) {
      toast.error(r.error.message?.trim() || "Вход через Google не удался");
      return;
    }
    // redirected: true → browser navigates away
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
            {mode === "in" ? "Вход в кабинет" : "Регистрация"}
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {onApps
              ? "Регистрация и вход на mindbloom.apps.grok.bot. Удобнее всего — код с почты."
              : "День, календарь, почта и дела — в одном месте."}
          </p>
          <a
            href="/demo"
            className="mt-4 flex w-full items-center justify-center rounded-2xl border border-line bg-chartreuse/35 px-4 py-3 text-center text-[16px] font-extrabold text-ink"
          >
            Смотреть демонстрацию без входа
          </a>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            Откроется кабинет с вымышленными данными. Ваш аккаунт и личные записи не подключаются.
          </p>

          <form onSubmit={otpSent ? verifyCode : submitPassword} className="mb-auth-form mt-6">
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

            {!otpSent && (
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
              </div>
            )}

            {otpSent && (
              <div className="mb-field">
                <label htmlFor="auth-otp">Код из письма</label>
                <input
                  id="auth-otp"
                  className="mb-input"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  placeholder="6 цифр"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
                <p className="mb-field-hint">Это одноразовый код, не ссылка. Загляните в «Спам».</p>
              </div>
            )}

            <button type="submit" disabled={busy} className="mb-btn mb-btn-primary mt-1 w-full">
              {busy
                ? "Подождите…"
                : otpSent
                  ? "Подтвердить код"
                  : mode === "in"
                    ? "Войти"
                    : "Зарегистрироваться"}
            </button>
          </form>

          <div className="mt-3 grid gap-2">
            <button type="button" disabled={busy} className="mb-btn w-full border border-line bg-card" onClick={() => void sendCode()}>
              {otpSent ? "Выслать код ещё раз" : "Войти по коду с почты"}
            </button>
            {otpSent && (
              <button
                type="button"
                className="text-[14px] font-bold underline underline-offset-4"
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                }}
              >
                Вернуться к паролю
              </button>
            )}
          </div>

          <p className="mb-auth-divider">или</p>

          <button
            type="button"
            disabled={busy}
            onClick={() => void socialGoogle()}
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
          {onApps && (
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Google на секунду откроет окно входа и вернёт вас на mindbloom.apps.grok.bot — не на
              сайт Lovable.
            </p>
          )}

          <button
            type="button"
            className="mt-5 text-[15px] font-bold underline underline-offset-4"
            onClick={() => {
              setMode(mode === "in" ? "up" : "in");
              setOtpSent(false);
              setOtp("");
            }}
          >
            {mode === "in" ? "Нет аккаунта? Создать" : "Уже есть аккаунт? Войти"}
          </button>
        </section>
      </div>
    </main>
  );
}
