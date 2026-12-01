import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConfirmationStep } from "../modals/purchase-steps/ConfirmationStep";
import { PaymentStep } from "../modals/purchase-steps/PaymentStep";
import { ActivationStep } from "../modals/purchase-steps/ActivationStep";
import { PurchaseFlow } from "../modals/PurchaseFlow";

const mockBuyProduct = vi.fn();
const mockProcessMercadoPagoBrick = vi.fn();
const mockResetFlow = vi.fn();
const mockCloseMpBrick = vi.fn();
const mockNavigateTo = vi.fn();

const mockPurchaseFlowState: {
  step: number;
  isProcessing: boolean;
  purchaseComplete: boolean;
  showConfetti: boolean;
  progress: number;
  statusMessage: string;
  mpBrickData: {
    productId: string;
    amount: number;
    currency: string;
    couponCode?: string;
  } | null;
} = {
  step: 1,
  isProcessing: false,
  purchaseComplete: false,
  showConfetti: false,
  progress: 0,
  statusMessage: "",
  mpBrickData: null,
};

vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    div: ({
      children,
      ...rest
    }: React.HTMLAttributes<HTMLDivElement> & Record<string, unknown>) => {
      const { initial: _i, animate: _a, exit: _e, transition: _t, ...domProps } = rest;
      void _i;
      void _a;
      void _e;
      void _t;
      return <div {...domProps}>{children}</div>;
    },
  },
}));

vi.mock("@/features/marketplace/hooks/usePurchaseFlow", () => ({
  usePurchaseFlow: () => ({
    ...mockPurchaseFlowState,
    handlePurchase: mockBuyProduct,
    resetFlow: mockResetFlow,
    closeMpBrick: mockCloseMpBrick,
    token: "tok-123",
    orgId: "org-123",
  }),
}));

vi.mock("@/features/marketplace/hooks/useCouponUsage", () => ({
  useCouponUsage: () => ({
    isUsed: false,
    isChecking: false,
    markCouponAsUsed: vi.fn(),
  }),
}));

vi.mock("@/features/control-center/hooks/useDashboardRouter", () => ({
  useDashboardRouter: () => ({
    navigateTo: mockNavigateTo,
  }),
}));

const mockGeoPricingState = {
  pricing: {
    country_code: "CO",
    exchange_rate: 1,
    ppp_factor: 1,
    currency: { code: "COP", is_zero_decimal: true },
    products: [
      {
        product_id: "prod-lingua-override",
        product_name: "CELAEST Lingua",
        original_price: 7,
        local_price: 25000,
        currency_code: "COP",
        is_override: true,
      },
    ],
  },
  formatPrice: (amount: number) => `COP ${Math.round(amount).toLocaleString("es-CO")}`,
};

vi.mock("@/features/billing/providers/GeoPricingProvider", () => ({
  useGeoPricing: () => mockGeoPricingState,
}));

vi.mock("@/features/shared/hooks/useSwipeDownToClose", () => ({
  useSwipeDownToClose: () => ({
    sheetRef: { current: null },
    bodyRef: { current: null },
    handlePillRef: { current: null },
    handleTouchStart: vi.fn(),
    handleTouchMove: vi.fn(),
    handleTouchEnd: vi.fn(),
    handlePointerDown: vi.fn(),
    handlePointerMove: vi.fn(),
    handlePointerUp: vi.fn(),
    handleBodyTouchStart: vi.fn(),
    handleBodyTouchMove: vi.fn(),
    handleBodyTouchEnd: vi.fn(),
    handlePillClick: vi.fn(),
  }),
}));

vi.mock("@/features/shared/components/SuccessConfetti", () => ({
  SuccessConfetti: () => null,
}));

vi.mock("@/features/marketplace/api/marketplace.api", () => ({
  marketplaceApi: {
    processMercadoPagoBrick: (...args: unknown[]) => mockProcessMercadoPagoBrick(...args),
  },
}));

describe("Payment Modal Redesigned Flow (Zero Regression)", () => {
  const originalMpKey = process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY = "TEST-MP-PUBLIC-KEY";
    mockPurchaseFlowState.step = 1;
    mockPurchaseFlowState.isProcessing = false;
    mockPurchaseFlowState.purchaseComplete = false;
    mockPurchaseFlowState.progress = 0;
    mockPurchaseFlowState.mpBrickData = null;
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY = originalMpKey;
    delete window.MercadoPago;
  });

  it("renders PurchaseFlow with centered 01/02/03 stepper and triggers handlePurchase on Step 1", () => {
    render(
      <PurchaseFlow
        isOpen={true}
        onClose={vi.fn()}
        product={{
          id: "prod-lingua",
          title: "CELAEST Lingua",
          base_price: 94737,
          currency: "COP",
          image: "/assets/lingua.jpg",
        }}
      />,
    );

    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.getByText("Confirmación")).toBeInTheDocument();
    expect(screen.getByText("02")).toBeInTheDocument();
    expect(screen.getByText("Pago")).toBeInTheDocument();
    expect(screen.getByText("03")).toBeInTheDocument();
    expect(screen.getByText("Activación")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Continuar al Pago/i }));
    expect(mockBuyProduct).toHaveBeenCalledWith("prod-lingua");
  });

  it("handles coupon apply and remove callbacks cleanly in ConfirmationStep", () => {
    const onApplyCoupon = vi.fn();
    const onRemoveCoupon = vi.fn();

    const { rerender } = render(
      <ConfirmationStep
        product={{ title: "CELAEST Lingua" }}
        originalPrice="COP 94.737"
        finalPrice="COP 94.737"
        hasCoupon={false}
        onApplyCoupon={onApplyCoupon}
        onContinue={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Aplicar Cupón/i }));
    const input = screen.getByPlaceholderText("ej. WELCOME");
    fireEvent.change(input, { target: { value: "welcome" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    expect(onApplyCoupon).toHaveBeenCalledWith("WELCOME");

    rerender(
      <ConfirmationStep
        product={{ title: "CELAEST Lingua" }}
        originalPrice="COP 94.737"
        finalPrice="COP 71.053"
        hasCoupon={true}
        couponCode="WELCOME"
        discountAmount="COP 23.684"
        discountPercentage={25}
        onRemoveCoupon={onRemoveCoupon}
        onContinue={vi.fn()}
      />,
    );

    expect(screen.getByText(/WELCOME · -25%/)).toBeInTheDocument();
    expect(screen.getByText("COP 71.053")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(onRemoveCoupon).toHaveBeenCalledTimes(1);
  });

  it("mounts Mercado Pago Payment Brick with Obsidian #09090b customVariables and preserves submit/back", async () => {
    const mockCreateBrick = vi.fn().mockImplementation(async (_name, _containerId, settings) => {
      settings.callbacks.onReady();
      return { unmount: vi.fn() };
    });

    window.MercadoPago = class {
      bricks() {
        return { create: mockCreateBrick };
      }
    } as unknown as Window["MercadoPago"];

    mockProcessMercadoPagoBrick.mockResolvedValue({ status: "approved", access: true });

    const onMpBack = vi.fn();
    const onMpApproved = vi.fn();

    render(
      <PaymentStep
        finalPrice="COP 71.053"
        isProcessing={false}
        progress={0}
        onPurchase={vi.fn()}
        mpBrickData={{
          productId: "prod-lingua",
          amount: 71053,
          currency: "COP",
          couponCode: "WELCOME",
        }}
        token="tok-123"
        orgId="org-123"
        onMpBack={onMpBack}
        onMpApproved={onMpApproved}
      />,
    );

    await waitFor(() => expect(mockCreateBrick).toHaveBeenCalledTimes(1));

    const [, containerId, settings] = mockCreateBrick.mock.calls[0];
    expect(containerId).toBe("mp-payment-brick-container");
    expect(settings.customization.visual.style.customVariables.formBackgroundColor).toBe("#09090b");
    expect(settings.customization.visual.style.customVariables.inputBackgroundColor).toBe("#0d0d11");

    await settings.callbacks.onSubmit({
      formData: {
        token: "card-tok-xyz",
        payment_method_id: "visa",
        installments: 1,
        payer: {
          email: "buyer@celaest.com",
          identification: { type: "CC", number: "1037648920" },
        },
      },
    });

    expect(mockProcessMercadoPagoBrick).toHaveBeenCalledWith(
      expect.objectContaining({
        product_id: "prod-lingua",
        coupon_code: "WELCOME",
        country: "CO",
        token: "card-tok-xyz",
        payment_method_id: "visa",
      }),
      "tok-123",
      "org-123",
    );
    expect(onMpApproved).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Volver/i }));
    expect(onMpBack).toHaveBeenCalledTimes(1);
  });

  it("renders Creem external redirect state cleanly when mpBrickData is null", () => {
    const onPurchase = vi.fn();

    render(
      <PaymentStep
        finalPrice="$18.00 USD"
        isProcessing={false}
        progress={0}
        onPurchase={onPurchase}
        mpBrickData={null}
      />,
    );

    expect(screen.getByText(/checkout seguro de Creem/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Pagar con Checkout Seguro/i }));
    expect(onPurchase).toHaveBeenCalledTimes(1);
  });

  it("renders both ActivationStep configuring and completed states cleanly", () => {
    const onGoToAssets = vi.fn();

    const { rerender } = render(
      <ActivationStep purchaseComplete={false} progress={65} onReset={vi.fn()} />,
    );
    expect(screen.getByText("Configurando tu Activo")).toBeInTheDocument();

    rerender(
      <ActivationStep
        purchaseComplete={true}
        progress={100}
        onReset={vi.fn()}
        onGoToAssets={onGoToAssets}
      />,
    );

    expect(screen.getByText("¡Completado!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ir a Mis Activos" }));
    expect(onGoToAssets).toHaveBeenCalledTimes(1);
  });

  it("displays exact backend regional override price (COP 25.000) in PurchaseFlow Step 1", () => {
    render(
      <PurchaseFlow
        isOpen={true}
        onClose={vi.fn()}
        product={{
          id: "prod-lingua-override",
          title: "CELAEST Lingua",
          base_price: 7,
          currency: "USD",
          image: "/assets/lingua.jpg",
        }}
      />,
    );

    expect(screen.getByText("COP 25.000")).toBeInTheDocument();
  });
});
