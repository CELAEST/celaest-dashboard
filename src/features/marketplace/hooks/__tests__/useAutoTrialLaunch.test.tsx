import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useAutoTrialLaunch } from "../useAutoTrialLaunch";
import { marketplaceService } from "../../services/marketplace.service";
import { setTrialLaunchIntent, clearTrialLaunchIntent } from "../../utils/authIntent";

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => mockSearchParams,
}));

vi.mock("sonner", () => ({
  toast: {
    loading: vi.fn(),
    dismiss: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const baseStatus = {
  campaign_id: "camp-1",
  coupon_code: "WELCOME",
  trial_days: 15,
  ai_requests_limit: 200,
  product_slug: "lingua",
  already_used: false,
  has_active_access: false,
  is_active_trial: false,
  eligible: true,
};

const claimPayload = {
  message: "ok",
  product_id: "prod-lingua",
  product_slug: "lingua",
  license_id: "lic-1",
  status: "trial",
  billing_cycle: "trial",
  access_type: "trial",
  trial_days: 15,
  expires_at: "2026-12-16T00:00:00Z",
  ai_requests_limit: 200,
  has_access: true,
};

describe("useAutoTrialLaunch", () => {
  const assignSpy = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    clearTrialLaunchIntent();
    mockSearchParams = new URLSearchParams();
    Object.defineProperty(window, "location", {
      value: {
        ...window.location,
        hostname: "dashboard.celaest.com",
        assign: assignSpy,
      },
      writable: true,
    });
  });

  it("shows neutral verification message before backend confirms eligibility", async () => {
    mockSearchParams = new URLSearchParams(
      "tab=marketplace&product=lingua&coupon=WELCOME&autolaunch=1",
    );
    let resolveStatus!: (val: typeof baseStatus) => void;
    vi.spyOn(marketplaceService, "getWelcomeTrialStatus").mockReturnValue(
      new Promise((resolve) => {
        resolveStatus = resolve;
      }),
    );

    const { result } = renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-pending-000",
        orgId: "org-0",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(result.current.trialState).toEqual({
        kind: "launching",
        message: "Verificando tu acceso a CELAEST Lingua...",
      });
    });

    resolveStatus({ ...baseStatus, already_used: true, has_active_access: false, eligible: false });
    await waitFor(() => {
      expect(result.current.trialState.kind).toBe("already_used");
    });
  });

  it("checks status first, claims WELCOME for eligible users, and redirects with trial_sync=1", async () => {
    mockSearchParams = new URLSearchParams(
      "tab=marketplace&product=lingua&coupon=WELCOME&autolaunch=1",
    );
    const statusSpy = vi
      .spyOn(marketplaceService, "getWelcomeTrialStatus")
      .mockResolvedValue({ ...baseStatus, eligible: true });
    const claimSpy = vi
      .spyOn(marketplaceService, "claimWelcomeTrial")
      .mockResolvedValue(claimPayload);

    renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-token-123",
        orgId: "org-1",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith("jwt-token-123", "org-1");
      expect(claimSpy).toHaveBeenCalledWith("jwt-token-123", "org-1");
      expect(mockReplace).toHaveBeenCalledWith("/?tab=marketplace");
      expect(assignSpy).toHaveBeenCalledWith(
        expect.stringContaining("https://lingua.celaest.com/auth/callback?trial_sync=1#access_token=jwt-token-123"),
      );
    });
  });

  it("resumes an already active 15-day trial without calling claimWelcomeTrial again", async () => {
    setTrialLaunchIntent({ productSlug: "lingua", couponCode: "WELCOME" });
    const futureDate = new Date(Date.now() + 10 * 86_400_000).toISOString();
    vi.spyOn(marketplaceService, "getWelcomeTrialStatus").mockResolvedValue({
      ...baseStatus,
      already_used: true,
      has_active_access: true,
      is_active_trial: true,
      expires_at: futureDate,
      eligible: false,
    });
    const claimSpy = vi.spyOn(marketplaceService, "claimWelcomeTrial");

    renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-token-456",
        orgId: "org-2",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(claimSpy).not.toHaveBeenCalled();
      expect(assignSpy).toHaveBeenCalledWith(
        expect.stringContaining("trial_sync=1#access_token=jwt-token-456"),
      );
    });
  });

  it("checks the account from landing even without a selected organization", async () => {
    mockSearchParams = new URLSearchParams("mode=signup&product=lingua&coupon=WELCOME");
    vi.spyOn(marketplaceService, "getWelcomeTrialStatus").mockResolvedValue({
      ...baseStatus,
      already_used: true,
      has_active_access: true,
      is_active_trial: false,
      eligible: false,
    });
    const claimSpy = vi.spyOn(marketplaceService, "claimWelcomeTrial");

    renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-paid-789",
        orgId: null,
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(claimSpy).not.toHaveBeenCalled();
      expect(assignSpy).toHaveBeenCalledWith(
        expect.stringContaining("trial_sync=1#access_token=jwt-paid-789"),
      );
    });
  });

  it("opens Lingua directly for users with active paid access", async () => {
    mockSearchParams = new URLSearchParams("mode=signup&product=lingua&coupon=WELCOME");
    vi.spyOn(marketplaceService, "getWelcomeTrialStatus").mockResolvedValue({
      ...baseStatus,
      already_used: true,
      has_active_access: true,
      is_active_trial: false,
      eligible: false,
    });
    const claimSpy = vi.spyOn(marketplaceService, "claimWelcomeTrial");

    renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-paid-789",
        orgId: "org-3",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(claimSpy).not.toHaveBeenCalled();
      expect(assignSpy).toHaveBeenCalledWith(
        expect.stringContaining("trial_sync=1#access_token=jwt-paid-789"),
      );
    });
  });

  it("never reclaims a used account even if eligible flag is stale", async () => {
    mockSearchParams = new URLSearchParams("product=lingua&coupon=WELCOME&autolaunch=1");
    vi.spyOn(marketplaceService, "getWelcomeTrialStatus").mockResolvedValue({
      ...baseStatus,
      already_used: true,
      has_active_access: false,
      is_active_trial: false,
      expires_at: "2026-10-01T00:00:00Z",
      eligible: true,
    });
    const claimSpy = vi.spyOn(marketplaceService, "claimWelcomeTrial");

    const { result } = renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-expired-111",
        orgId: "org-4",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(result.current.trialState.kind).toBe("already_used");
    });
    expect(claimSpy).not.toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith("/?tab=marketplace");
  });

  it("blocks blind redirect and exposes already_used modal state when trial expired", async () => {
    mockSearchParams = new URLSearchParams("product=lingua&coupon=WELCOME&autolaunch=1");
    vi.spyOn(marketplaceService, "getWelcomeTrialStatus").mockResolvedValue({
      ...baseStatus,
      already_used: true,
      has_active_access: false,
      is_active_trial: false,
      expires_at: "2026-10-01T00:00:00Z",
      eligible: false,
    });
    const claimSpy = vi.spyOn(marketplaceService, "claimWelcomeTrial");

    const { result } = renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-expired-111",
        orgId: "org-4",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(result.current.trialState.kind).toBe("already_used");
    });
    expect(claimSpy).not.toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith("/?tab=marketplace");
  });

  it("sets recoverable network error state and allows retrying successfully", async () => {
    mockSearchParams = new URLSearchParams("product=lingua&coupon=WELCOME&autolaunch=1");
    const statusSpy = vi
      .spyOn(marketplaceService, "getWelcomeTrialStatus")
      .mockRejectedValueOnce(new Error("Failed to fetch"))
      .mockResolvedValueOnce({ ...baseStatus, eligible: true });
    vi.spyOn(marketplaceService, "claimWelcomeTrial").mockResolvedValue(claimPayload);

    const { result } = renderHook(() =>
      useAutoTrialLaunch({
        isAuthenticated: true,
        accessToken: "jwt-retry-222",
        orgId: "org-5",
        isOrgsLoading: false,
      }),
    );

    await waitFor(() => {
      expect(result.current.trialState.kind).toBe("error");
    });
    expect(assignSpy).not.toHaveBeenCalled();

    await act(async () => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledTimes(2);
      expect(assignSpy).toHaveBeenCalledWith(
        expect.stringContaining("trial_sync=1#access_token=jwt-retry-222"),
      );
    });
  });
});
