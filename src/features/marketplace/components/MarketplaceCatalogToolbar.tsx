"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CaretDown, MagnifyingGlass, SlidersHorizontal, SortDescending } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useCategories } from "@/features/assets/hooks/useCategories";
import type { CatalogPriceRange } from "../hooks/useMarketplaceCatalog";
import type { SearchFilter } from "../types";
import styles from "./MarketplaceCatalogToolbar.module.css";

interface Props {
  count?: number;
  query: string;
  category: string;
  sort: SearchFilter["sort"];
  tier: string;
  rating: number;
  price: CatalogPriceRange;
  coupon: ReactNode;
  plansAction: ReactNode;
  onQuery: (value: string) => void;
  onCategory: (value: string) => void;
  onSort: (value: SearchFilter["sort"]) => void;
  onTier: (value: string) => void;
  onRating: (value: number) => void;
  onPrice: (value: CatalogPriceRange) => void;
}

const plans = ["Starter+", "Pro Tier", "Enterprise"];
const sorts = ["price_asc", "price_desc", "rating"] as const;

export function MarketplaceCatalogToolbar({
  count, query, category, sort, tier, rating, price, coupon, plansAction,
  onQuery, onCategory, onSort, onTier, onRating, onPrice,
}: Props) {
  const t = useTranslations("marketplace");
  const { categories } = useCategories(true);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const controls = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const activeCount = Number(tier !== "all") + Number(rating > 0) + Number(price !== "all");

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!controls.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <header className={styles.catalog}>
      <div className={styles.heading}>
        <h2>{t("catalog")}</h2>
        {count !== undefined && <span aria-live="polite">{t("solutions_available", { count })}</span>}
        <div className={styles.actions}>{plansAction}{coupon}</div>
      </div>
      <div className={styles.bar}>
        <div className={styles.categories} role="group" aria-label={t("categories")}>
          <button type="button" aria-pressed={!category} onClick={() => onCategory("")}>{t("all_categories")}</button>
          {categories.map(item => {
            const value = item.slug || item.id;
            return <button type="button" key={item.id} aria-pressed={category === value} onClick={() => onCategory(value)}>{item.name}</button>;
          })}
        </div>
        <div className={styles.tools}>
          <label className={styles.search}>
            <MagnifyingGlass size={16} aria-hidden="true" />
            <input type="search" aria-label={t("catalog_search")} placeholder={t("catalog_search")} value={query} onChange={event => onQuery(event.target.value)} />
          </label>
          <div ref={controls} className={styles.filters}>
            <button className={styles.control} ref={trigger} type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
              <SlidersHorizontal size={16} aria-hidden="true" />{t("filters")}{activeCount > 0 && <span>{activeCount}</span>}
            </button>
            {open && (
              <div className={styles.panel} id={panelId}>
                <label>{t("plan_filter")}<select value={tier} onChange={event => onTier(event.target.value)}>
                  <option value="all">{t("all_plans")}</option>
                  {plans.map(plan => <option key={plan}>{plan}</option>)}
                </select></label>
                <label>{t("rating")}<select value={rating} onChange={event => onRating(Number(event.target.value))}>
                  <option value={0}>{t("all_ratings")}</option>
                  <option value={5}>5 ★</option>
                  {[4, 3].map(value => <option key={value} value={value}>{value} ★ {t("and_above")}</option>)}
                </select></label>
                <label>{t("price_filter")}<select value={price} onChange={event => onPrice(event.target.value as CatalogPriceRange)}>
                  <option value="all">{t("all_prices")}</option>
                  <option value="free">{t("free")}</option>
                  <option value="0-50">$1 – $50</option>
                  <option value="50-200">$50 – $200</option>
                  <option value="200+">$200+</option>
                </select></label>
                {activeCount > 0 && <button type="button" onClick={() => { onTier("all"); onRating(0); onPrice("all"); }}>{t("clear_filters")}</button>}
              </div>
            )}
          </div>
          <label className={styles.sort}>
            <select aria-label={t("catalog_sort")} value={sort ?? "newest"} onChange={event => onSort(event.target.value as SearchFilter["sort"])}>
              <option value="newest">{t("catalog_sort_default")}</option>
              {sorts.map(value => <option key={value} value={value}>{t(`catalog_sort_${value}`)}</option>)}
            </select>
            <SortDescending size={16} className={styles.sortIcon} aria-hidden="true" />
            <CaretDown size={12} aria-hidden="true" />
          </label>
        </div>
      </div>
    </header>
  );
}
