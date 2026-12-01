import type { ResolvedPricingContext } from "../types";

export interface CouponInput {
  type: "percentage" | "fixed_amount";
  value: number;
}

export interface ResolveProductPricingInput {
  productId?: string;
  basePrice: number;
  currency?: string;
  pricing: ResolvedPricingContext | null;
  coupon?: CouponInput | null;
}

export interface ResolvedProductPricingResult {
  isGeoPriced: boolean;
  isOverride: boolean;
  localBasePrice: number;
  discountAmount: number;
  finalPrice: number;
  discountPercentage: number;
  currencyCode: string;
}

/**
 * Single source of truth for resolving localized product pricing and coupon discounts.
 * Prioritizes backend regional product overrides (`pricing.products`), falling back to
 * `basePrice * ppp_factor * exchange_rate` so cards, detail modals, checkout Step 01,
 * and payment gateways always display and charge the exact same amount.
 */
export function resolveProductPricing({
  productId,
  basePrice,
  currency = "USD",
  pricing,
  coupon,
}: ResolveProductPricingInput): ResolvedProductPricingResult {
  const isGeoPriced = Boolean(
    pricing && pricing.country_code && pricing.country_code !== "US",
  );
  const resolvedProduct = productId
    ? pricing?.products?.find((p) => p.product_id === productId)
    : undefined;
  const isOverride = Boolean(resolvedProduct?.is_override);

  const exchangeRate = pricing?.exchange_rate ?? 1;
  const pppFactor = pricing?.ppp_factor ?? 1;
  const isZeroDecimal = pricing?.currency?.is_zero_decimal ?? false;

  const roundLocal = (v: number): number =>
    isZeroDecimal ? Math.round(v) : Math.round(v * 100) / 100;

  let localBasePrice = basePrice;
  if (isGeoPriced) {
    localBasePrice = resolvedProduct
      ? resolvedProduct.local_price
      : roundLocal(basePrice * pppFactor * exchangeRate);
  } else if (resolvedProduct && resolvedProduct.is_override) {
    localBasePrice = resolvedProduct.local_price;
  }

  const currencyCode = isGeoPriced
    ? resolvedProduct?.currency_code || pricing?.currency?.code || currency
    : currency;

  let discountAmount = 0;
  let finalPrice = localBasePrice;
  let discountPercentage = 0;

  if (coupon && localBasePrice > 0) {
    if (coupon.type === "percentage") {
      discountPercentage = coupon.value;
      discountAmount = isGeoPriced
        ? roundLocal(localBasePrice * (coupon.value / 100))
        : Math.round(localBasePrice * (coupon.value / 100) * 100) / 100;
    } else if (coupon.type === "fixed_amount") {
      if (isOverride && basePrice > 0) {
        const ratio = Math.min(1, coupon.value / basePrice);
        discountAmount = roundLocal(localBasePrice * ratio);
      } else {
        discountAmount = isGeoPriced
          ? roundLocal(coupon.value * pppFactor * exchangeRate)
          : coupon.value;
      }
      discountPercentage =
        localBasePrice > 0
          ? Math.round((discountAmount / localBasePrice) * 100)
          : 0;
    }

    if (discountAmount > localBasePrice) {
      discountAmount = localBasePrice;
    }
    finalPrice = Math.max(0, localBasePrice - discountAmount);
  }

  return {
    isGeoPriced,
    isOverride,
    localBasePrice,
    discountAmount,
    finalPrice,
    discountPercentage,
    currencyCode,
  };
}
