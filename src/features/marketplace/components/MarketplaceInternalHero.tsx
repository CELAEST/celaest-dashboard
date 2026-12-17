"use client";

import React, { useState } from "react";
import { preload } from "react-dom";
import { useTranslations } from "next-intl";
import { useCouponUsage } from "../hooks/useCouponUsage";
import { useMarketplaceCouponStore } from "../store";
import { marketplaceService } from "../services/marketplace.service";
import { useApiAuth } from "@/lib/use-api-auth";
import { useOrgStore } from "@/features/shared/stores/useOrgStore";
import { toast } from "sonner";
import { LinguaTrialBanner } from "./LinguaTrialBanner";

interface MarketplaceInternalHeroProps {
  isOrgLoading?: boolean;
  onTrialClaimed?: () => void;
}

/**
 * MarketplaceInternalHero
 *
 * Commercial banner for the internal / authenticated marketplace view.
 *
 * Never renders while loading or checking coupon eligibility (`isChecking` /
 * `isOrgLoading`), avoiding any brief flash when the coupon is already used.
 */
export const MarketplaceInternalHero: React.FC<MarketplaceInternalHeroProps> = ({
  isOrgLoading = false,
  onTrialClaimed,
}) => {
  const t = useTranslations("marketplace");
  const { isUsed, isChecking, isTrialEligible, markCouponAsUsed } = useCouponUsage();
  const { activeCoupon, setCoupon } = useMarketplaceCouponStore();
  const { token } = useApiAuth();
  const orgId = useOrgStore((s) => s.currentOrg?.id ?? null);
  const [claiming, setClaiming] = useState(false);

  const [copied, setCopied] = useState(false);

  const handleClaimWelcomeTrial = async () => {
    if (claiming) return;
    navigator.clipboard?.writeText?.("WELCOME")?.catch?.(() => {});

    if (!token) {
      setCoupon({
        code: "WELCOME",
        type: "percentage",
        value: 100,
        isTrial: true,
        trialDays: 15,
      });
      setCopied(true);
      toast.success(
        "Cupón WELCOME seleccionado: 15 días gratis de CELAEST Lingua al completar tu acceso.",
      );
      setTimeout(() => setCopied(false), 2400);
      return;
    }

    setClaiming(true);
    try {
      const status = await marketplaceService.getWelcomeTrialStatus(token, orgId);
      if (status.has_active_access || status.already_used) {
        markCouponAsUsed();
        if (status.has_active_access) onTrialClaimed?.();
        else toast.info("Esta cuenta ya utilizó los 15 días gratuitos de Lingua.");
        return;
      }
      if (status.eligible !== true || status.already_used !== false || status.has_active_access !== false) {
        toast.error("No pudimos confirmar si puedes usar la prueba. Vuelve a verificar.");
        return;
      }
      await marketplaceService.claimWelcomeTrial(token, orgId);
      setCopied(true);
      markCouponAsUsed();
      onTrialClaimed?.();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message.toLowerCase() : "";
      if (msg.includes("409") || msg.includes("already") || msg.includes("usado") || msg.includes("utilizaste")) {
        toast.info("Tu prueba gratuita WELCOME ya fue activada anteriormente.");
        markCouponAsUsed();
      } else {
        toast.error("No se pudo activar tu prueba gratuita. Inténtalo de nuevo.");
      }
    } finally {
      setClaiming(false);
    }
  };

  // Load the portrait in parallel, without displaying the offer before verification.
  if (token && !isUsed && isChecking) {
    preload("/images/banners/lingua-liam.webp", { as: "image", fetchPriority: "high" });
  }
  if (isUsed || isChecking || isOrgLoading || !isTrialEligible) {
    return null;
  }

  const isCouponActive = ["WELCOME", "WELCOM", "EARLYBIRD"].includes(activeCoupon?.code ?? "");
  const buttonLabel = claiming
    ? t("promo_banner_internal_claiming")
    : copied || isCouponActive
      ? t("promo_banner_internal_selected")
      : t("promo_banner_internal_apply");

  return (
    <LinguaTrialBanner
      buttonLabel={buttonLabel}
      busy={claiming}
      onAction={() => void handleClaimWelcomeTrial()}
    />
  );
};
