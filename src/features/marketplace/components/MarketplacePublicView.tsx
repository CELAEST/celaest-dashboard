"use client";

import React, { useCallback, useState } from "react";
import { MarketplacePublicHero } from "./MarketplacePublicHero";
import { ProductCardCompact } from "./ProductCardCompact";
import { UpcomingReleaseCard, UPCOMING_RELEASES } from "./UpcomingReleaseCard";
import { MarketplaceProduct } from "../types";
import { useMarketplaceCatalog } from "../hooks/useMarketplaceCatalog";
import { MarketplaceCatalogToolbar } from "./MarketplaceCatalogToolbar";
import { MarketplacePlansAction } from "./MarketplacePlansAction";
import { CouponFAB } from "./CouponFAB";
import { MagnifyingGlass, ArrowCounterClockwise } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { AuthPromptProvider } from "../context/AuthPromptContext";
import { setAuthIntent, MarketplaceAuthIntent } from "../utils/authIntent";

const LoginModal = dynamic(
  () =>
    import("@/features/auth/components/LoginModal").then((m) => ({
      default: m.LoginModal,
    })),
  { ssr: false },
);

const ProductDetailModal = dynamic(
  () =>
    import("./modals/ProductDetailModal").then((m) => ({
      default: m.ProductDetailModal,
    })),
  { ssr: false },
);

export function MarketplacePublicView() {
  const t = useTranslations("marketplace");

  const [loginReason, setLoginReason] = useState<"purchase" | "trial" | "coupon" | null>(null);
  const [detailProduct, setDetailProduct] = useState<MarketplaceProduct | null>(
    null,
  );

  const {
    visibleProducts, loading: isLoading, toolbar, resetCatalog, showUpcoming,
    error: marketplaceError, refresh: refreshMarketplace,
  } = useMarketplaceCatalog();

  const handleViewDetails = (product: MarketplaceProduct) => {
    setDetailProduct(product);
  };

  const handlePurchaseAction = (product?: MarketplaceProduct) => {
    if (product) {
      sessionStorage.setItem("pending_purchase_modal_id", product.id);
      // Persistimos el intent para que el dashboard reabra el modal tras autenticación
      setAuthIntent({ productId: product.id, tab: "overview" });
    }
    setLoginReason("purchase");
  };

  const handleRequestLogin = useCallback((intent: MarketplaceAuthIntent) => {
    setAuthIntent(intent);
    sessionStorage.setItem("pending_purchase_modal_id", intent.productId);
    setLoginReason("purchase");
  }, []);

  return (
    <AuthPromptProvider onRequestLogin={handleRequestLogin}>
      <div className="flex flex-col w-full min-w-0 bg-[#020202] selection:bg-violet-500/25 selection:text-white">
        <MarketplacePublicHero onStartTrial={() => setLoginReason("trial")} />

        <div
          className="relative bg-[#020202] px-6 sm:px-10 lg:px-16 pb-24 sm:pb-32 pt-6 sm:pt-8 overflow-visible"
          id="marketplace-catalog"
        >
          {/* Subtle landing atmospheric aura */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(167,139,250,0.05),transparent_70%)]" />

          <div className="relative z-10 max-w-[85rem] mx-auto mb-5">
            <MarketplaceCatalogToolbar
              {...toolbar}
              plansAction={<MarketplacePlansAction isPublic />}
              coupon={<CouponFAB onRequireLogin={() => setLoginReason("coupon")} />}
            />
          </div>

          {isLoading ? (
            <div className="max-w-[85rem] mx-auto grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[#09090b] border border-white/[0.06] aspect-16/10 animate-pulse flex flex-col justify-end p-5"
                >
                  <div className="h-4 w-1/3 bg-white/[0.05] rounded mb-2" />
                  <div className="h-3 w-2/3 bg-white/[0.03] rounded" />
                </div>
              ))}
            </div>
          ) : marketplaceError && visibleProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[320px] sm:min-h-[380px] w-full max-w-md mx-auto p-6 sm:p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/8 flex items-center justify-center text-white/40 mb-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
                <ArrowCounterClockwise size={24} weight="duotone" className="text-white/40" />
              </div>
              <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-white/40 mb-1 font-semibold">
                Catálogo
              </span>
              <h3 className="text-base font-bold text-white tracking-tight font-jakarta">
                Error al sincronizar el catálogo
              </h3>
              <p className="text-xs text-white/40 max-w-xs mx-auto mt-1.5 leading-relaxed font-sans">
                {marketplaceError || "No se pudo conectar con el catálogo en este momento."}
              </p>
              <button
                type="button"
                onClick={() => refreshMarketplace()}
                className="mt-5 w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-mono font-semibold uppercase tracking-wider text-white/80 hover:text-violet-200 bg-white/[0.05] hover:bg-violet-500/10 border border-white/10 hover:border-violet-500/30 transition-all cursor-pointer shadow-xs active:scale-95 flex items-center justify-center gap-2"
              >
                <ArrowCounterClockwise size={13} weight="bold" />
                <span>Reintentar conexión</span>
              </button>
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[320px] sm:min-h-[380px] w-full max-w-md mx-auto p-6 sm:p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/8 flex items-center justify-center text-white/40 mb-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
                <MagnifyingGlass size={24} weight="duotone" className="text-white/40" />
              </div>
              <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-white/40 mb-1 font-semibold">
                Catálogo
              </span>
              <h3 className="text-base font-bold text-white tracking-tight font-jakarta">
                {t("no_products_found")}
              </h3>
              <p className="text-xs text-white/40 max-w-xs mx-auto mt-1.5 leading-relaxed font-sans">
                No hay productos que coincidan con los criterios seleccionados. Prueba a restablecer los filtros para explorar el catálogo completo.
              </p>
              <button
                type="button"
                onClick={resetCatalog}
                className="mt-5 w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-mono font-semibold uppercase tracking-wider text-white/80 hover:text-violet-200 bg-white/[0.05] hover:bg-violet-500/10 border border-white/10 hover:border-violet-500/30 transition-all cursor-pointer shadow-xs active:scale-95 flex items-center justify-center gap-2"
              >
                <ArrowCounterClockwise size={13} weight="bold" />
                <span>{t("clear_filters")}</span>
              </button>
            </div>
          ) : (
            <div className="max-w-[85rem] mx-auto grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {visibleProducts.map((product, index) => (
                <ProductCardCompact
                  key={product.id}
                  product={product}
                  onSelect={() => handlePurchaseAction(product)}
                  onViewDetails={() => handleViewDetails(product)}
                  accessLevel="none"
                  priority={index < 3}
                />
              ))}
              {showUpcoming &&
                UPCOMING_RELEASES.map((item) => (
                  <UpcomingReleaseCard key={item.id} item={item} />
                ))}
            </div>
          )}
        </div>

        {/* Modals */}
        <LoginModal
          isOpen={loginReason !== null}
          onClose={() => setLoginReason(null)}
          message={t(loginReason === "trial" ? "promo_banner_login_to_try" : loginReason === "coupon" ? "catalog_coupon_login" : "login_to_acquire")}
        />

        {detailProduct && (
          <ProductDetailModal
            initialProduct={detailProduct}
            onClose={() => setDetailProduct(null)}
            onPurchase={() => {
              handlePurchaseAction(detailProduct);
              setDetailProduct(null);
            }}
          />
        )}
      </div>
    </AuthPromptProvider>
  );
}
