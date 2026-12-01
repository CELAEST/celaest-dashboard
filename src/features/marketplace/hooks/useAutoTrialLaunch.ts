"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { marketplaceService } from "../services/marketplace.service";
import { consumeTrialLaunchIntent } from "../utils/authIntent";
import { buildSaasLaunchUrl, resolveSaasExternalUrl } from "../utils/saasLauncher";

export type AutoTrialState =
  | { kind: "idle" }
  | { kind: "launching"; message: string }
  | { kind: "already_used"; expiresAt?: string | null; freeLaunchUrl: string }
  | { kind: "error"; code: "unauthorized" | "network"; message: string };

interface UseAutoTrialLaunchOptions {
  isAuthenticated: boolean;
  accessToken?: string | null;
  orgId?: string | null;
  isOrgsLoading: boolean;
}

function buildTrialLaunchTarget(accessToken: string): string {
  const baseUrl = resolveSaasExternalUrl({ slug: "lingua", product_type: "saas" });
  const raw = buildSaasLaunchUrl(baseUrl, accessToken);
  if (!raw) return "";
  const hashIdx = raw.indexOf("#");
  if (hashIdx === -1) {
    return `${raw}${raw.includes("?") ? "&" : "?"}trial_sync=1`;
  }
  const beforeHash = raw.slice(0, hashIdx);
  const hash = raw.slice(hashIdx);
  const sep = beforeHash.includes("?") ? "&" : "?";
  return `${beforeHash}${sep}trial_sync=1${hash}`;
}

function computeRemainingDays(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const msLeft = new Date(expiresAt).getTime() - Date.now();
  if (!Number.isFinite(msLeft) || msLeft <= 0) return null;
  return Math.max(1, Math.ceil(msLeft / 86_400_000));
}

function classifyTrialError(err: unknown): "already_used" | "unauthorized" | "network" {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (
    msg.includes("409") ||
    msg.includes("already") ||
    msg.includes("usado") ||
    msg.includes("utilizaste") ||
    msg.includes("coupon_already_used")
  ) {
    return "already_used";
  }
  if (
    msg.includes("401") ||
    msg.includes("unauthorized") ||
    msg.includes("expired") ||
    msg.includes("token")
  ) {
    return "unauthorized";
  }
  return "network";
}

/**
 * Verifies WELCOME trial eligibility first, handles active/eligible/expired/error
 * states explicitly, and redirects into CELAEST Lingua with forced entitlement sync.
 */
export function useAutoTrialLaunch({
  isAuthenticated,
  accessToken,
  orgId,
  isOrgsLoading,
}: UseAutoTrialLaunchOptions) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const hasRunRef = useRef(false);
  const [trialState, setTrialState] = useState<AutoTrialState>({ kind: "idle" });

  const executeTrialFlow = useCallback(
    async (token: string, organizationId: string) => {
      setTrialState({
        kind: "launching",
        message: "Verificando tu elegibilidad para los 15 días gratis...",
      });
      toast.loading("Verificando tu acceso a CELAEST Lingua...", {
        id: "lingua-autolaunch",
      });

      const redirectWithSync = (successMsg: string) => {
        const targetUrl = buildTrialLaunchTarget(token);
        router.replace("/?tab=marketplace");
        toast.dismiss("lingua-autolaunch");
        toast.success(successMsg);
        if (targetUrl) {
          window.location.assign(targetUrl);
        } else {
          setTrialState({ kind: "idle" });
        }
      };

      try {
        const status = await marketplaceService.getWelcomeTrialStatus(token, organizationId);

        if (status.has_active_access && !status.is_active_trial) {
          redirectWithSync("Ya tienes acceso completo a CELAEST Lingua. Abriendo...");
          return;
        }

        if (status.has_active_access && status.is_active_trial) {
          const days = computeRemainingDays(status.expires_at);
          const msg = days
            ? `Tu prueba de 15 días sigue activa (te quedan ${days} días). Abriendo CELAEST Lingua...`
            : "Tu prueba gratuita sigue activa. Abriendo CELAEST Lingua...";
          redirectWithSync(msg);
          return;
        }

        if (status.eligible) {
          setTrialState({
            kind: "launching",
            message: "Activando tus 15 días gratis en CELAEST Lingua...",
          });
          toast.loading("Activando tus 15 días gratis en CELAEST Lingua...", {
            id: "lingua-autolaunch",
          });
          await marketplaceService.claimWelcomeTrial(token, organizationId);
          redirectWithSync("¡15 días gratis activados! Abriendo CELAEST Lingua con acceso completo...");
          return;
        }

        toast.dismiss("lingua-autolaunch");
        router.replace("/?tab=marketplace");
        setTrialState({
          kind: "already_used",
          expiresAt: status.expires_at ?? null,
          freeLaunchUrl: buildTrialLaunchTarget(token),
        });
      } catch (err: unknown) {
        toast.dismiss("lingua-autolaunch");
        const kind = classifyTrialError(err);
        if (kind === "already_used") {
          router.replace("/?tab=marketplace");
          setTrialState({
            kind: "already_used",
            freeLaunchUrl: buildTrialLaunchTarget(token),
          });
          return;
        }
        if (kind === "unauthorized") {
          setTrialState({
            kind: "error",
            code: "unauthorized",
            message:
              "Tu sesión expiró al verificar tu prueba gratuita. Vuelve a iniciar sesión o reintenta.",
          });
          return;
        }
        setTrialState({
          kind: "error",
          code: "network",
          message:
            "No pudimos conectar con el servidor para activar tus 15 días gratis. Reintenta en un momento.",
        });
      }
    },
    [router],
  );

  useEffect(() => {
    if (hasRunRef.current) return;
    if (!isAuthenticated || !accessToken || isOrgsLoading || !orgId) return;

    const paramProduct = searchParams.get("product")?.toLowerCase();
    const paramCoupon = searchParams.get("coupon")?.toUpperCase();
    const paramAutoLaunch = searchParams.get("autolaunch");
    const isUrlTrigger =
      paramProduct === "lingua" &&
      (paramAutoLaunch === "1" || paramCoupon === "WELCOME");
    const storedIntent = isUrlTrigger ? null : consumeTrialLaunchIntent();
    const isStoredTrigger = storedIntent?.productSlug?.toLowerCase() === "lingua";

    if (!isUrlTrigger && !isStoredTrigger) return;

    hasRunRef.current = true;
    void Promise.resolve().then(() => executeTrialFlow(accessToken, orgId));
  }, [isAuthenticated, accessToken, orgId, isOrgsLoading, searchParams, executeTrialFlow]);

  const dismiss = useCallback(() => {
    setTrialState({ kind: "idle" });
    router.replace("/?tab=marketplace");
  }, [router]);

  const retry = useCallback(() => {
    if (accessToken && orgId) {
      void executeTrialFlow(accessToken, orgId);
    }
  }, [accessToken, orgId, executeTrialFlow]);

  return {
    trialState,
    isLaunchingTrial: trialState.kind === "launching",
    retry,
    dismiss,
  };
}
