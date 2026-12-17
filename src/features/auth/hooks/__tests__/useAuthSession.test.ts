import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAuthStore } from "../../stores/useAuthStore";
import { useAuthSession } from "../useAuthSession";

const { auth, verifySession } = vi.hoisted(() => ({
  auth: {
    getUser: vi.fn(),
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
  },
  verifySession: vi.fn(async () => ({ valid: true })),
}));
vi.mock("@/lib/supabase/client", () => ({ getSupabaseBrowserClient: () => ({ auth }) }));
vi.mock("../../services/auth.service", () => ({ authService: { verifySession } }));

afterEach(() => {
  act(() => useAuthStore.getState().reset());
  localStorage.clear();
  vi.clearAllMocks();
});

it("ignores a legacy session written by another tab during initialization", async () => {
  auth.getUser.mockImplementation(async () => {
    localStorage.setItem("celaest-auth-storage", JSON.stringify({
      state: { user: { id: "old" }, session: { accessToken: "legacy" } },
    }));
    return { data: { user: null } };
  });
  await act(async () => { renderHook(() => useAuthSession()); });
  expect(useAuthStore.getState().session).toBeNull();
  expect(verifySession).not.toHaveBeenCalled();
  expect(localStorage.getItem("celaest-auth-storage")).not.toContain("legacy");
});

it("restores a verified Supabase cookie session without copying tokens to storage", async () => {
  const user = { id: "cookie-user", email: "user@example.com" };
  auth.getUser.mockResolvedValue({ data: { user } });
  auth.getSession.mockResolvedValue({ data: { session: {
    user, access_token: "cookie-access", refresh_token: "cookie-refresh",
  } } });
  renderHook(() => useAuthSession());
  await waitFor(() => expect(useAuthStore.getState().isBackendSynced).toBe(true));
  expect(useAuthStore.getState().session).toMatchObject({
    accessToken: "cookie-access", refreshToken: "cookie-refresh", user: { id: user.id },
  });
  expect(verifySession).toHaveBeenCalledWith("cookie-access");
  expect(localStorage.getItem("celaest-auth-storage")).not.toMatch(/cookie-access|cookie-refresh/);
});
