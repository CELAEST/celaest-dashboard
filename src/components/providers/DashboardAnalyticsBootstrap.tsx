"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  initDashboardAnalytics,
  trackDashboardRouteView,
} from "@/lib/analytics";

export function DashboardAnalyticsBootstrap() {
  const pathname = usePathname();
  const initializedRef = useRef(false);

  useEffect(() => {
    initDashboardAnalytics();
    initializedRef.current = true;
  }, []);

  useEffect(() => {
    if (!initializedRef.current || !pathname) return;
    trackDashboardRouteView(pathname);
  }, [pathname]);

  return null;
}
