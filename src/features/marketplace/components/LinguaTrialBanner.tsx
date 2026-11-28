"use client";

import { useId } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import styles from "./MarketplaceInternalHero.module.css";

interface LinguaTrialBannerProps {
  buttonLabel: string;
  onAction: () => void;
  busy?: boolean;
}

export function LinguaTrialBanner({ buttonLabel, onAction, busy = false }: LinguaTrialBannerProps) {
  const t = useTranslations("marketplace");
  const titleId = useId();

  return (
    <div className={styles.container}>
      <section className={styles.banner} aria-labelledby={titleId}>
        <header className={styles.heading}>
          <p className={styles.brand}>CELAEST Lingua</p>
          <h2 id={titleId}>{t("promo_banner_internal_title")}</h2>
        </header>
        <div className={styles.portrait}>
          <Image
            src="/images/banners/lingua-liam.webp"
            alt={t("promo_banner_internal_portrait")}
            width={720}
            height={720}
            loading="eager"
            unoptimized
          />
        </div>
        <div className={styles.offer}>
          <p>{t("promo_banner_internal_subtitle")}</p>
          <div className={styles.actions}>
            <button type="button" disabled={busy} aria-busy={busy} onClick={onAction}>
              {buttonLabel}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <span>{t("promo_banner_internal_no_card")}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
