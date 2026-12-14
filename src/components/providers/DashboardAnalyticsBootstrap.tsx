"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  initDashboardAnalytics,
  setOwnerOptOut,
  trackDashboardRouteView,
} from "@/lib/analytics";
import { useAuth } from "@/features/auth/contexts/AuthContext";
import { useRole } from "@/features/auth/hooks/useAuthorization";

export function DashboardAnalyticsBootstrap() {
  const pathname = usePathname();
  const { isLoading } = useAuth();
  const { isSuperAdmin } = useRole();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    if (isSuperAdmin) {
      setOwnerOptOut(true);
      initializedRef.current = false;
      return;
    }
    if (!initializedRef.current) {
      initDashboardAnalytics();
      initializedRef.current = true;
    }
  }, [isLoading, isSuperAdmin]);

  useEffect(() => {
    if (isLoading || isSuperAdmin || !initializedRef.current || !pathname) return;
    trackDashboardRouteView(pathname);
  }, [isLoading, isSuperAdmin, pathname]);

  return null;
}
