import { beforeEach, expect, it, vi } from "vitest";
import { oauthReturnPath } from "@/lib/oauth-return-path";
const mocks = vi.hoisted(() => ({ details: vi.fn(), approve: vi.fn(), deny: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { oauth: { getAuthorizationDetails: mocks.details, approveAuthorization: mocks.approve, denyAuthorization: mocks.deny } } } }));
import { consentDecision, consentDetails } from "@/lib/oauth-consent";
beforeEach(() => { vi.clearAllMocks(); });
it("preserves a complete local consent URL, query and fragment", () => {
  expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=one#decision")).toBe("/.lovable/oauth/consent?authorization_id=one#decision");
});
it.each(["//outside.invalid", "/\\outside.invalid", "https://outside.invalid", "/\u0000outside", "/\u007foutside", undefined])("rejects unsafe auth return %s", value => expect(oauthReturnPath(value)).toBe("/"));
it("returns approved provider redirect only after success", async () => {
  mocks.approve.mockResolvedValue({ data: { redirect_url: "https://client.invalid/approved" }, error: null });
  expect(await consentDecision("id", true)).toBe("https://client.invalid/approved");
  expect(mocks.approve).toHaveBeenCalledWith("id", { skipBrowserRedirect: true });
  expect(mocks.deny).not.toHaveBeenCalled();
});
it("returns denied provider redirect only after success", async () => {
  mocks.deny.mockResolvedValue({ data: { redirect_url: "https://client.invalid/denied" }, error: null });
  expect(await consentDecision("id", false)).toBe("https://client.invalid/denied");
});
it.each([true, false])("failed decision %s remains a failure and is retryable", async approve => {
  const fn = approve ? mocks.approve : mocks.deny;
  fn.mockResolvedValue({ data: null, error: { message: "provider failure" } });
  await expect(consentDecision("id", approve)).rejects.toThrow("Не удалось");
});
it("supports already-authorized redirect details", async () => {
  mocks.details.mockResolvedValue({ data: { redirect_url: "https://client.invalid/approved" }, error: null });
  expect(await consentDetails("id")).toEqual({ redirect_url: "https://client.invalid/approved" });
});
it("missing ID, expired ID and provider failure never create approval", async () => {
  await expect(consentDetails("")).rejects.toThrow("нет запроса");
  expect(mocks.details).not.toHaveBeenCalled();
  mocks.details.mockResolvedValue({ data: null, error: { message: "expired" } });
  await expect(consentDetails("expired")).rejects.toThrow("истёк");
  expect(mocks.approve).not.toHaveBeenCalled();
});