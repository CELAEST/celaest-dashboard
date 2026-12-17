"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApiAuth } from "@/lib/use-api-auth";
import { QUERY_KEYS } from "@/features/shared/constants/queryKeys";
import { analyticsApi, type VisitorHistoryKind, type VisitorHistoryResponse } from "../api/analytics.api";

function uniqueRows<T>(rows: T[], id: (row: T) => string | number) {
  const seen = new Set<string | number>();
  return rows.filter((row) => {
    const key = id(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// The newer copy wins. Only loading older rows advances the tail cursor.
function mergeHistory(newer: VisitorHistoryResponse, older?: VisitorHistoryResponse): VisitorHistoryResponse {
  return {
    ...newer,
    sessions: uniqueRows([...(newer.sessions ?? []), ...(older?.sessions ?? [])], row => row.session_id),
    recent_registrations: uniqueRows([...(newer.recent_registrations ?? []), ...(older?.recent_registrations ?? [])], row => row.id),
    recent_events: uniqueRows([...(newer.recent_events ?? []), ...(older?.recent_events ?? [])], row => row.id),
    next_cursor: older ? older.next_cursor : newer.next_cursor,
  };
}

export function useVisitorTelemetry(
  period: "day" | "week" | "month",
  surface: string,
  enabled = true,
  historyPeriod = "all",
  kind: VisitorHistoryKind = "sessions",
) {
  const { token, orgId } = useApiAuth();
  const canQuery = Boolean(token && orgId && enabled);

  const funnelQuery = useQuery({
    queryKey: QUERY_KEYS.analytics.visitorFunnel(orgId || "", period, surface),
    queryFn: () => analyticsApi.getVisitorFunnel(token!, orgId!, period, surface),
    enabled: canQuery,
    staleTime: 30_000,
    refetchInterval: 45_000,
  });

  const client = useQueryClient();
  const key = [...QUERY_KEYS.analytics.visitorHistory(orgId || "", historyPeriod, surface), kind];
  const fetchPage = (cursor?: string) => analyticsApi.getVisitorHistory(
    token!, orgId!, historyPeriod, surface, 50, kind, cursor,
  );
  const historyQuery = useQuery({
    queryKey: key,
    queryFn: async ({signal}) => {
      const ids = (page: VisitorHistoryResponse) => kind === "sessions"
        ? (page.sessions ?? []).map(row => row.session_id)
        : kind === "events" ? (page.recent_events ?? []).map(row => String(row.id))
        : (page.recent_registrations ?? []).map(row => String(row.id));
      const previous = client.getQueryData<VisitorHistoryResponse>(key);
      const known = new Set(previous ? ids(previous) : []);
      const seen = new Set<string>();
      let page = await fetchPage();
      let head = page;
      // Bridge bursts of new traffic before reusing the existing oldest cursor.
      while (known.size && page.next_cursor && !ids(page).some(id => known.has(id))) {
        if (signal.aborted || seen.has(page.next_cursor)) throw new Error("History refresh interrupted");
        seen.add(page.next_cursor);
        page = await fetchPage(page.next_cursor);
        head = mergeHistory(head, page);
      }
      return mergeHistory(head, client.getQueryData<VisitorHistoryResponse>(key));
    },
    enabled: canQuery,
    staleTime: 30_000,
    refetchInterval: 45_000,
  });

  const older = useMutation({
    mutationKey: key,
    mutationFn: async (cursor: string) => {
      const page = await fetchPage(cursor);
      client.setQueryData<VisitorHistoryResponse>(key, current =>
        current?.next_cursor === cursor ? mergeHistory(current, page) : current,
      );
    },
  });
  const cursor = historyQuery.data?.next_cursor;

  const loadOlder = canQuery && cursor ? () => older.mutate(cursor) : undefined;
  const retryHistory = canQuery && historyQuery.isError
    ? () => { void historyQuery.refetch(); }
    : older.isError ? loadOlder : undefined;

  return {
    retryHistory,
    historyLoading: historyQuery.isLoading,
    loadOlder,
    loadingOlder: older.isPending,
    history: canQuery ? historyQuery.data ?? null : null,
    funnel: funnelQuery.data ?? null,
    isLoading: funnelQuery.isLoading || historyQuery.isLoading,
    isFetching: funnelQuery.isFetching || historyQuery.isFetching,
    error: funnelQuery.error || historyQuery.error,
    refresh: () => {
      if (!canQuery) return;
      void funnelQuery.refetch();
      void historyQuery.refetch();
    },
  };
}
