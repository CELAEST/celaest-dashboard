/**
 * ProductModalSidebar Tests
 * Tests for ownership status display and button interactions
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ProductModalSidebar } from "../ProductModalSidebar";
import { MarketplaceProduct } from "../../../types";
import type { ResolvedPricingContext } from "@/features/billing/types";

const mockGeoState: {
  pricing: ResolvedPricingContext | null;
  formatPrice: (price: number) => string;
} = {
  pricing: null,
  formatPrice: (price: number) => `$${price} USD`,
};

// Mock ThemeContext
vi.mock("@/features/shared/hooks/useTheme", () => ({
  useTheme: () => ({ theme: "dark" }),
}));

// Mock useApiAuth
vi.mock("@/lib/use-api-auth", () => ({
  useApiAuth: () => ({ token: "mock-token", orgId: "mock-org-id" }),
}));

// Mock GeoPricingProvider hook
vi.mock("@/features/billing/providers/GeoPricingProvider", () => ({
  useGeoPricing: () => mockGeoState,
}));

// Mock formatCurrency
vi.mock("@/lib/utils", () => ({
  formatCurrency: (price: number, currency: string) => `$${price} ${currency}`,
}));

const mockProduct: MarketplaceProduct = {
  id: "test-id-123",
  organization_id: "org-123",
  slug: "test-product",
  name: "Test Product",
  short_description: "A test product",
  description: "Full description",
  base_price: 99.99,
  currency: "USD",
  category_id: "cat-1",
  category_name: "Software",
  rating_avg: 4.5,
  rating_count: 10,
  thumbnail_url: "https://example.com/thumb.jpg",
  images: [],
  tags: ["test"],
  features: [],
  technical_stack: [],
  seller_name: "Test Seller",
  created_at: "2024-01-01T00:00:00Z",
  version: "1.0.0",
};

describe("ProductModalSidebar", () => {
  describe("Not Owned State", () => {
    it("displays price when not owned", () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(screen.getByText(/\$99\.99/)).toBeInTheDocument();
    });

    it('displays "Comprar Ahora" button when not owned', () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(
        screen.getByRole("button", { name: /comprar ahora/i }),
      ).toBeInTheDocument();
    });

    it("calls onPurchase when purchase button is clicked", () => {
      const onPurchase = vi.fn();
      render(
        <ProductModalSidebar product={mockProduct} onPurchase={onPurchase} />,
      );

      fireEvent.click(screen.getByRole("button", { name: /comprar ahora/i }));

      expect(onPurchase).toHaveBeenCalledTimes(1);
    });

    it('does not display "ADQUIRIDO" badge when not owned', () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(screen.queryByText("ADQUIRIDO")).not.toBeInTheDocument();
    });
  });

  describe("Owned State", () => {
    it('displays "ADQUIRIDO" badge when owned', () => {
      render(<ProductModalSidebar product={mockProduct} isOwned={true} />);

      expect(screen.getByText("ADQUIRIDO")).toBeInTheDocument();
    });

    it("displays download button when owned", () => {
      render(<ProductModalSidebar product={mockProduct} isOwned={true} />);

      expect(
        screen.getByRole("button", { name: /descargar/i }),
      ).toBeInTheDocument();
    });

    it('displays "Ver Licencia" button when owned', () => {
      render(<ProductModalSidebar product={mockProduct} isOwned={true} />);

      expect(
        screen.getByRole("button", { name: /ver licencia/i }),
      ).toBeInTheDocument();
    });

    it("does not display purchase button when owned", () => {
      render(<ProductModalSidebar product={mockProduct} isOwned={true} />);

      expect(
        screen.queryByRole("button", { name: /comprar ahora/i }),
      ).not.toBeInTheDocument();
    });

    it("does not display price when owned", () => {
      render(<ProductModalSidebar product={mockProduct} isOwned={true} />);

      expect(screen.queryByText(/\$99\.99/)).not.toBeInTheDocument();
    });

    it("calls onDownload when download button is clicked", () => {
      const onDownload = vi.fn();
      render(
        <ProductModalSidebar
          product={mockProduct}
          isOwned={true}
          onDownload={onDownload}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /descargar/i }));

      expect(onDownload).toHaveBeenCalledTimes(1);
    });

    it("calls onViewLicense when license button is clicked", () => {
      const onViewLicense = vi.fn();
      render(
        <ProductModalSidebar
          product={mockProduct}
          isOwned={true}
          onViewLicense={onViewLicense}
        />,
      );

      fireEvent.click(screen.getByRole("button", { name: /ver licencia/i }));

      expect(onViewLicense).toHaveBeenCalledTimes(1);
    });
  });

  describe("Product Info Section", () => {
    it("displays seller name", () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(screen.getByText("Test Seller")).toBeInTheDocument();
    });

    it("displays category", () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(screen.getByText("Software")).toBeInTheDocument();
    });

    it("displays technical defect refund policy badge", () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(screen.getByText(/Política de Reembolso por Fallo Técnico/i)).toBeInTheDocument();
    });
  });

  describe("Tags Section", () => {
    it("displays tags when present", () => {
      render(<ProductModalSidebar product={mockProduct} />);

      expect(screen.getByText("test")).toBeInTheDocument();
    });

    it("does not display tags section when no tags", () => {
      const productWithoutTags = { ...mockProduct, tags: [] };
      render(<ProductModalSidebar product={productWithoutTags} />);

      expect(screen.queryByText("Categorías y Tags")).not.toBeInTheDocument();
    });
  });

  describe("Regional Override Parity", () => {
    it("displays exact backend regional override price (COP 25,000) in detail sidebar", () => {
      mockGeoState.pricing = {
        country_code: "CO",
        country_name: "Colombia",
        currency: { code: "COP", name: "Colombian Peso", symbol: "$", decimals: 0, symbol_pos: "before", is_zero_decimal: true },
        ppp_factor: 0.35,
        exchange_rate: 4150,
        plans: [],
        products: [
          {
            product_id: mockProduct.id,
            product_name: mockProduct.name,
            original_price: 7,
            local_price: 25000,
            currency_code: "COP",
            is_override: true,
          },
        ],
      };
      mockGeoState.formatPrice = (amt: number) =>
        `COP ${Math.round(amt).toLocaleString("en-US")}`;

      render(<ProductModalSidebar product={{ ...mockProduct, base_price: 7 }} />);
      expect(screen.getByText("COP 25,000")).toBeInTheDocument();

      mockGeoState.pricing = null;
      mockGeoState.formatPrice = (price: number) => `$${price} USD`;
    });
  });
});
