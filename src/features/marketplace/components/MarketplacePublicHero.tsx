"use client";

import { useTranslations } from "next-intl";
import { LinguaTrialBanner } from "./LinguaTrialBanner";

export function MarketplacePublicHero({ onStartTrial }: { onStartTrial: () => void }) {
  const t = useTranslations("marketplace");

  function startTrial() {
    void navigator.clipboard?.writeText("WELCOME").catch(() => {});
    onStartTrial();
  }

  return (
    <div className="mx-auto w-full max-w-[88.5rem]">
      <LinguaTrialBanner buttonLabel={t("promo_banner_internal_apply")} onAction={startTrial} />
    </div>
  );
}
