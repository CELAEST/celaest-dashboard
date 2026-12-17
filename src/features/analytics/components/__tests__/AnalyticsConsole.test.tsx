import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AnalyticsConsole } from "../AnalyticsConsole";

vi.mock("@/features/analytics/hooks/useAnalytics", () => ({ useAnalytics: () => ({ isDark: false }) }));
vi.mock("@/features/auth/hooks/useAuthorization", () => ({ useRole: () => ({ isSuperAdmin: true }) }));
vi.mock("@/components/layout/PageLayout", () => ({ PageBanner: ({ actions }: { actions: ReactNode }) => actions }));
vi.mock("@/features/roi/components/ROICard", () => ({ ROICard: () => <div>ROI</div> }));
vi.mock("../console/SystemUptime", () => ({ SystemUptime: () => <div>Uptime</div> }));
vi.mock("../console/ResourceAllocation", () => ({ ResourceAllocation: () => null }));
vi.mock("../console/EventLogs", () => ({ EventLogs: () => <div>Logs</div> }));
vi.mock("@/lib/analytics", () => ({ setOwnerOptOut: vi.fn() }));
vi.mock("@/features/analytics/hooks/useVisitorTelemetry", () => ({
  useVisitorTelemetry: () => ({
    funnel: { total_sessions: 10, cta_clicks: 3, cta_conversion_rate: 30 },
    history: {
      sessions: [{
        session_id: "s1",
        last_seen_at: "2026-01-01T12:00:00Z",
        furthest_section: "pricing",
        max_scroll_pct: 75,
        dwell_seconds: 42,
      }],
    },
  }),
}));

it("muestra el recuento y la tasa de sesiones con CTA, no de clics", () => {
  render(<AnalyticsConsole />);
  expect(screen.getByText("3 (30.0%)")).toBeInTheDocument();
  expect(screen.getByText("Sesiones con CTA")).toBeInTheDocument();
});

it("identifica el máximo avance sin atribuir una parada al visitante", () => {
  render(<AnalyticsConsole />);
  expect(screen.getByText("Sección más avanzada: #pricing (75%)")).toBeInTheDocument();
});

it("abre Usuarios reales primero y permite acceder a los dos diagnósticos", async () => {
  render(<AnalyticsConsole />);
  expect(screen.getAllByRole("button")[0]).toHaveTextContent("Usuarios reales");
  expect(screen.queryByText("ROI")).not.toBeInTheDocument();
  expect(screen.getByText("0s")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Centro de comando" }));
  expect(await screen.findByText("Uptime")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Terminal del sistema" }));
  expect(await screen.findByText("Logs")).toBeInTheDocument();
});
