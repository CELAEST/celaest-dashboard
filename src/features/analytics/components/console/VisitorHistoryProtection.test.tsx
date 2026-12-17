import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { VisitorTelemetryPanel } from "./VisitorTelemetryPanel";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/analytics", () => ({ setOwnerOptOut: vi.fn() }));
vi.mock("@/features/analytics/hooks/useVisitorTelemetry", () => ({
  useVisitorTelemetry: () => ({ isLoading: true, refresh: vi.fn() }),
}));
vi.mock("./VisitorKpiStrip", () => ({ VisitorKpiStrip: () => null }));
vi.mock("./VisitorHistoryTerminal", () => ({ VisitorHistoryTerminal: () => null }));
vi.mock("./VisitorFunnelCard", () => ({ VisitorFunnelCard: () => null }));

it("keeps global history deletion out of the filtered visitor view", () => {
  render(<VisitorTelemetryPanel isDark />);
  expect(screen.getByText("visitors_refresh")).toBeTruthy();
  expect(screen.queryByText("visitors_clear_sessions")).toBeNull();
});
