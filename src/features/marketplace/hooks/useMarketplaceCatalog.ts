"use client";

import { useState } from "react";
import { useMarketplaceProducts } from "./useMarketplaceProducts";
import { UPCOMING_RELEASES } from "../components/UpcomingReleaseCard";
import type { SearchFilter } from "../types";

export const catalogPriceRanges = {
  all: [undefined, undefined],
  free: [0, 0],
  "0-50": [0, 50],
  "50-200": [50, 200],
  "200+": [200, undefined],
} as const;

export type CatalogPriceRange = keyof typeof catalogPriceRanges;

export function useMarketplaceCatalog() {
  const catalog = useMarketplaceProducts();
  const { filters, products, searchWithDebounce, updateFilters } = catalog;
  const [draft, setDraft] = useState<string>();
  const [tier, setTier] = useState("all");
  const [rating, setRating] = useState(0);
  const price = (Object.keys(catalogPriceRanges) as CatalogPriceRange[]).find(key => {
    const [min, max] = catalogPriceRanges[key];
    return filters.min_price === min && filters.max_price === max;
  }) ?? "all";

  const visibleProducts = products.filter(product => {
    const productTier = product.min_plan_tier >= 3 ? "Enterprise"
      : product.min_plan_tier === 2 ? "Pro Tier" : "Starter+";
    return (tier === "all" || tier === productTier) && (product.rating_avg ?? 0) >= rating;
  });
  const showUpcoming = tier === "all" && !filters.q && !filters.category;
  const total = tier === "all" && rating === 0 ? catalog.total : visibleProducts.length;

  function changePrice(range: CatalogPriceRange) {
    const [min_price, max_price] = catalogPriceRanges[range];
    updateFilters({ min_price, max_price });
  }

  function changeRating(value: number) {
    setRating(value);
    if (value > 0) updateFilters({ sort: "rating" });
  }

  function changeQuery(value: string) {
    setDraft(value);
    searchWithDebounce(value.trim());
  }

  function resetCatalog() {
    setDraft(undefined);
    setTier("all");
    setRating(0);
    catalog.reset();
  }

  return {
    ...catalog,
    visibleProducts,
    showUpcoming,
    resetCatalog,
    toolbar: {
      count: catalog.loading || catalog.error ? undefined : total + (showUpcoming && visibleProducts.length ? UPCOMING_RELEASES.length : 0),
      query: draft ?? filters.q ?? "",
      category: filters.category ?? "",
      sort: filters.sort,
      tier,
      rating,
      price,
      onQuery: changeQuery,
      onCategory: (category: string) => updateFilters({ category }),
      onSort: (sort: SearchFilter["sort"]) => updateFilters({ sort }),
      onTier: setTier,
      onRating: changeRating,
      onPrice: changePrice,
    },
  };
}
