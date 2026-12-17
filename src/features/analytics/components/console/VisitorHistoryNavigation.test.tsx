import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VisitorTelemetryPanel } from "./VisitorTelemetryPanel";

const get = vi.hoisted(() => vi.fn());
vi.mock("@phosphor-icons/react", () => ({ Terminal: () => null, ShieldCheck: () => null, ArrowsClockwise: () => null }));
vi.mock("@/lib/api-client", () => ({ api: { get } }));
vi.mock("@/lib/use-api-auth", () => ({ useApiAuth: () => ({ token: "test", orgId: "org" }) }));
vi.mock("next-intl", () => ({ useLocale: () => "es", useTranslations: () => (key: string) => key }));
vi.mock("@/lib/analytics", () => ({ setOwnerOptOut: vi.fn() }));
vi.mock("./VisitorKpiStrip", () => ({ VisitorKpiStrip: () => null }));
vi.mock("./VisitorFunnelCard", () => ({ VisitorFunnelCard: () => null }));

afterEach(() => { cleanup(); get.mockReset(); });

function mount(history: (params: unknown) => unknown) {
  get.mockImplementation((url, { params }) => url.endsWith("/history") ? history(params) : Promise.resolve({}));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><VisitorTelemetryPanel isDark /></QueryClientProvider>);
}

it("keeps the history range independent from the KPI period", async () => {
  const history = vi.fn().mockResolvedValue({ sessions: [] });
  mount(history);
  await waitFor(() => expect(history).toHaveBeenCalledWith({ period: "all", surface: "all", kind: "sessions", limit: "50" }));
  const range = await screen.findByDisplayValue("Todo el historial");
  fireEvent.click(screen.getByRole("button", { name: "visitors_period_day" }));
  await waitFor(() => expect(get).toHaveBeenCalledWith(expect.stringMatching(/funnel$/), expect.objectContaining({ params: { period: "day", surface: "all" } })));
  expect(history).toHaveBeenCalledTimes(1);
  fireEvent.change(range, { target: { value: "month" } });
  await waitFor(() => expect(history).toHaveBeenLastCalledWith(expect.objectContaining({ period: "month" })));
});

const session = (session_id: string, source = session_id) => ({ session_id, source });

it("retains a path to intervening rows after more than one page of new visits", async () => {
  const history = vi.fn()
    .mockResolvedValueOnce({sessions: [session("oldest")]})
    .mockResolvedValueOnce({sessions: [session("latest")], next_cursor: "gap"})
    .mockResolvedValueOnce({sessions: [session("middle"),session("oldest")]});
  mount(history);
  await screen.findByText("oldest");
  fireEvent.click(screen.getByText("visitors_refresh"));
  await screen.findByText("latest");
  expect(screen.getByText("oldest")).toBeTruthy();
  expect(history).toHaveBeenLastCalledWith(expect.objectContaining({cursor:"gap"}));
  expect(await screen.findByText("middle")).toBeTruthy();
  expect(screen.getAllByText("oldest")).toHaveLength(1);
});

it("retains distinct older rows and the tail cursor across refreshes and tabs", async () => {
  const history = vi.fn()
    .mockResolvedValueOnce({ sessions: [session("one")], next_cursor: "a+/=" })
    .mockResolvedValueOnce({ sessions: [session("one"), session("two")], next_cursor: "tail" })
    .mockResolvedValueOnce({ sessions: [session("new"), session("one", "updated")], next_cursor: "head" })
    .mockResolvedValueOnce({ recent_registrations: [], next_cursor: "reg" })
    .mockResolvedValueOnce({ recent_registrations: [{ id: "r", source: "signup" }] })
    .mockResolvedValueOnce({ recent_events: [], next_cursor: "evt" })
    .mockResolvedValueOnce({ recent_events: [{ id: 5, path: "/example" }] })
    .mockResolvedValueOnce({ sessions: [session("three")] });
  mount(history);
  const older = async () => fireEvent.click(await screen.findByText("Cargar anteriores"));
  await older();
  expect(await screen.findByText("two")).toBeTruthy();
  expect(screen.getAllByText("one")).toHaveLength(1);
  fireEvent.click(screen.getByText("visitors_refresh"));
  expect(await screen.findByText("updated")).toBeTruthy();
  expect(screen.queryByText("one")).toBeNull();
  for (const [tab, label] of [["registrations", "signup"], ["events", "/example"]]) {
    fireEvent.click(screen.getByText(`visitors_history_${tab}`));
    await older();
    expect(await screen.findByText(label)).toBeTruthy();
    expect(screen.queryByText("Cargar anteriores")).toBeNull();
  }
  fireEvent.click(screen.getByText("visitors_history_sessions"));
  expect(await screen.findByText("two")).toBeTruthy();
  await older();
  expect(await screen.findByText("three")).toBeTruthy();
  expect(history.mock.calls.map(([q]) => [q.kind, q.cursor])).toEqual([
    ["sessions", undefined], ["sessions", "a+/="], ["sessions", undefined],
    ["registrations", undefined], ["registrations", "reg"],
    ["events", undefined], ["events", "evt"], ["sessions", "tail"],
  ]);
});

it("retries head and cursor errors without exposing details or clearing history", async () => {
  const failure = new Error("private-detail");
  const history = vi.fn().mockRejectedValueOnce(failure)
    .mockResolvedValueOnce({ sessions: [session("existing")], next_cursor: "opaque" })
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce({ sessions: [session("previous")] })
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce({ sessions: [session("fresh")] });
  mount(history);
  const retry = async () => {
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).not.toContain("private-detail");
    fireEvent.click(screen.getByText("Reintentar"));
  };
  await retry();
  fireEvent.click(await screen.findByText("Cargar anteriores"));
  await retry();
  expect(await screen.findByText("previous")).toBeTruthy();
  expect(history).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: "opaque" }));
  fireEvent.click(screen.getByText("visitors_refresh"));
  await retry();
  expect(await screen.findByText("fresh")).toBeTruthy();
  expect(screen.getByText("existing")).toBeTruthy();
  expect(screen.getByText("previous")).toBeTruthy();
});
