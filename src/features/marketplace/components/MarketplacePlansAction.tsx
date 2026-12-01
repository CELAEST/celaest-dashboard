"use client";

import { useState } from "react";
import { SquaresFour } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import styles from "./MarketplaceCatalogToolbar.module.css";

const UpgradePlanModal = dynamic(
  () => import("@/features/billing/components/modals/UpgradePlanModal").then(module => module.UpgradePlanModal),
  { ssr: false },
);

export function MarketplacePlansAction({ isPublic = false }: { isPublic?: boolean }) {
  const t = useTranslations("marketplace");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const content = <><SquaresFour size={16} aria-hidden="true" />{t("view_plans")}</>;

  if (isPublic) {
    return <a className={styles.plans} href={`https://celaest.com/${locale.startsWith("es") ? "es" : "en"}#pricing`}>{content}</a>;
  }

  return (
    <>
      <button className={styles.plans} type="button" aria-haspopup="dialog" onClick={() => setIsOpen(true)}>{content}</button>
      {isOpen && <UpgradePlanModal isOpen onClose={() => setIsOpen(false)} />}
    </>
  );
}
