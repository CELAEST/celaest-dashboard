"use client";

import { useGeoPricing } from "../providers/GeoPricingProvider";
import { resolveProductPricing } from "../utils/resolveProductPricing";
import { formatCurrency } from "@/lib/utils";

/**
 * useLocalProductPrice formats a USD-denominated product base price using the
 * resolved geo-pricing (including backend regional overrides) for the current user.
 */
export function useLocalProductPrice() {
  const { pricing, formatPrice } = useGeoPricing();
  const isGeoPriced = !!(
    pricing &&
    pricing.country_code &&
    pricing.country_code !== "US"
  );
  const exchangeRate = pricing?.exchange_rate ?? 1;

  const localize = (usdPrice: number, productId?: string): number =>
    resolveProductPricing({
      productId,
      basePrice: usdPrice,
      pricing,
    }).localBasePrice;

  const format = (
    usdPrice: number,
    fallbackCurrency = "USD",
    productId?: string,
  ): string =>
    isGeoPriced
      ? formatPrice(localize(usdPrice, productId))
      : formatCurrency(usdPrice, fallbackCurrency);

  return { isGeoPriced, exchangeRate, localize, format, formatPrice };
}
