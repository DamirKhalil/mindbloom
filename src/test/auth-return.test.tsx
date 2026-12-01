import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ComponentType } from "react";

const next = "/.lovable/oauth/consent?authorization_id=qa-return#decision";
const mocks = vi.hoisted(() => ({
  component: null as ComponentType | null,
  password: vi.fn(),
  signup: vi.fn(),
  social: vi.fn(),
  otp: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: { component: ComponentType }) => {
    mocks.component = options.component;
    return { useSearch: () => ({ next: "/.lovable/oauth/consent?authorization_id=qa-return#decision" }) };
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: mocks.password,
      signUp: mocks.signup,
      signInWithOtp: mocks.otp,
      verifyOtp: vi.fn(),
    },
  },
}));
vi.mock("@/lib/social-auth", () => ({
  LOVABLE_APP_ORIGIN: "https://mindbloom-elena.lovable.app",
  onCursorAppsHost: () => false,
  openAuthPopup: () => null,
  signInWithSocial: mocks.social,
}));
vi.mock("@/lib/oauth-apps-return", () => ({ forwardOAuthSessionToApps: async () => false }));
import "@/routes/auth";
const original = window.location;
beforeEach(() => {
  mocks.replace.mockReset();
  mocks.password.mockReset().mockResolvedValue({ data: { session: {} }, error: null });
  mocks.signup.mockReset().mockResolvedValue({ data: { session: null }, error: null });
  mocks.otp.mockReset().mockResolvedValue({ data: {}, error: null });
  mocks.social.mockReset().mockResolvedValue({ error: null });
  Object.defineProperty(window, "location", {
    configurable: true,
    value: {
      origin: "https://mindbloom-elena.lovable.app",
      hostname: "mindbloom-elena.lovable.app",
      replace: mocks.replace,
      href: "https://mindbloom-elena.lovable.app/auth",
    },
  });
  const Component = mocks.component;
  if (!Component) throw new Error("Auth component missing");
  render(<Component />);
});
afterEach(() => {
  cleanup();
  Object.defineProperty(window, "location", { configurable: true, value: original });
});
function fill() {
  fireEvent.change(screen.getByLabelText("Почта"), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByLabelText("Пароль"), { target: { value: "test-only-password" } });
}
it("password sign-in consumes the full consent return path", async () => {
  fill();
  fireEvent.click(screen.getByRole("button", { name: /^Войти$/ }));
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(next));
});
it("registration preserves the confirmation link host", async () => {
  fireEvent.click(screen.getByRole("button", { name: "Нет аккаунта? Создать" }));
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
  await waitFor(() =>
    expect(mocks.signup).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "test-only-password",
      options: { emailRedirectTo: "https://mindbloom-elena.lovable.app/auth" },
    }),
  );
});
it("Google sign-in preserves the same consent return", async () => {
  fireEvent.click(screen.getByRole("button", { name: "Продолжить с Google" }));
  await waitFor(() => expect(mocks.social).toHaveBeenCalledWith("google", next));
});
