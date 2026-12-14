"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApiAuth } from "@/lib/use-api-auth";
import { QUERY_KEYS } from "@/features/shared/constants/queryKeys";
import { analyticsApi } from "../api/analytics.api";

export function useVisitorTelemetry(
  period: "day" | "week" | "month",
  surface: string,
  enabled = true,
) {
  const { token, orgId } = useApiAuth();
  const queryClient = useQueryClient();
  const canQuery = Boolean(token && orgId && enabled);

  const funnelQuery = useQuery({
    queryKey: QUERY_KEYS.analytics.visitorFunnel(orgId || "", period, surface),
    queryFn: () => analyticsApi.getVisitorFunnel(token!, orgId!, period, surface),
    enabled: canQuery,
    staleTime: 30_000,
    refetchInterval: 45_000,
  });

  const historyQuery = useQuery({
    queryKey: QUERY_KEYS.analytics.visitorHistory(orgId || "", period, surface),
    queryFn: () => analyticsApi.getVisitorHistory(token!, orgId!, period, surface, 50, 0),
    enabled: canQuery,
    staleTime: 30_000,
    refetchInterval: 45_000,
  });

  const clearMutation = useMutation({
    mutationFn: () => analyticsApi.clearVisitorSessions(token!, orgId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.analytics.all });
    },
  });

  return {
    funnel: funnelQuery.data ?? null,
    history: historyQuery.data ?? null,
    isLoading: funnelQuery.isLoading || historyQuery.isLoading,
    isFetching: funnelQuery.isFetching || historyQuery.isFetching,
    error: funnelQuery.error || historyQuery.error,
    clearSessions: () => clearMutation.mutateAsync(),
    isClearing: clearMutation.isPending,
    refresh: () => {
      void funnelQuery.refetch();
      void historyQuery.refetch();
    },
  };
}
