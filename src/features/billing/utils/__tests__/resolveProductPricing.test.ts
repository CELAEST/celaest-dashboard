import { describe, expect, it } from "vitest";
import { resolveProductPricing } from "../resolveProductPricing";
import type { ResolvedPricingContext } from "../../types";

const linguaId = "prod-lingua-uuid";
const otherId = "prod-other-uuid";

const coPricingWithLinguaOverride: ResolvedPricingContext = {
  country_code: "CO",
  country_name: "Colombia",
  currency: {
    code: "COP",
    name: "Colombian Peso",
    symbol: "$",
    decimals: 0,
    symbol_pos: "before",
    is_zero_decimal: true,
  },
  ppp_factor: 0.35,
  exchange_rate: 4150,
  plans: [],
  products: [
    {
      product_id: linguaId,
      product_name: "CELAEST Lingua",
      original_price: 7,
      local_price: 25000,
      currency_code: "COP",
      is_override: true,
    },
  ],
};

describe("resolveProductPricing", () => {
  it("uses exact backend regional override (25,000 COP) for Lingua in CO instead of raw PPP*FX (10,168 / 17,684)", () => {
    const res = resolveProductPricing({
      productId: linguaId,
      basePrice: 7,
      currency: "USD",
      pricing: coPricingWithLinguaOverride,
      coupon: null,
    });

    expect(res.isGeoPriced).toBe(true);
    expect(res.isOverride).toBe(true);
    expect(res.localBasePrice).toBe(25000);
    expect(res.finalPrice).toBe(25000);
    expect(res.discountAmount).toBe(0);
    expect(res.currencyCode).toBe("COP");
  });

  it("scales percentage coupons cleanly against the 25,000 COP override", () => {
    const res25 = resolveProductPricing({
      productId: linguaId,
      basePrice: 7,
      currency: "USD",
      pricing: coPricingWithLinguaOverride,
      coupon: { type: "percentage", value: 25 },
    });

    expect(res25.discountAmount).toBe(6250);
    expect(res25.finalPrice).toBe(18750);

    const res100 = resolveProductPricing({
      productId: linguaId,
      basePrice: 7,
      currency: "USD",
      pricing: coPricingWithLinguaOverride,
      coupon: { type: "percentage", value: 100 },
    });

    expect(res100.discountAmount).toBe(25000);
    expect(res100.finalPrice).toBe(0);
  });

  it("scales fixed-amount USD coupons proportionally against manual regional override", () => {
    const halfOff = resolveProductPricing({
      productId: linguaId,
      basePrice: 7,
      currency: "USD",
      pricing: coPricingWithLinguaOverride,
      coupon: { type: "fixed_amount", value: 3.5 },
    });

    expect(halfOff.discountAmount).toBe(12500);
    expect(halfOff.finalPrice).toBe(12500);

    const capped = resolveProductPricing({
      productId: linguaId,
      basePrice: 7,
      currency: "USD",
      pricing: coPricingWithLinguaOverride,
      coupon: { type: "fixed_amount", value: 20 },
    });

    expect(capped.discountAmount).toBe(25000);
    expect(capped.finalPrice).toBe(0);
  });

  it("falls back to basePrice * ppp_factor * exchange_rate when product has no override", () => {
    const res = resolveProductPricing({
      productId: otherId,
      basePrice: 20,
      currency: "USD",
      pricing: coPricingWithLinguaOverride,
      coupon: null,
    });

    expect(res.isGeoPriced).toBe(true);
    expect(res.isOverride).toBe(false);
    // 20 * 0.35 * 4150 = 29050
    expect(res.localBasePrice).toBe(29050);
    expect(res.finalPrice).toBe(29050);
  });

  it("keeps USD pricing when pricing context is null or US", () => {
    const res = resolveProductPricing({
      productId: linguaId,
      basePrice: 7,
      currency: "USD",
      pricing: null,
      coupon: { type: "percentage", value: 50 },
    });

    expect(res.isGeoPriced).toBe(false);
    expect(res.localBasePrice).toBe(7);
    expect(res.discountAmount).toBe(3.5);
    expect(res.finalPrice).toBe(3.5);
    expect(res.currencyCode).toBe("USD");
  });
});
