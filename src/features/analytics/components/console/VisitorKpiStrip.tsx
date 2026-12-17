"use client";

import React from "react";
import { Users, Pulse, Clock, ArrowsDownUp, CursorClick, UserPlus } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import type { VisitorFunnelSummary } from "@/features/analytics/api/analytics.api";

interface VisitorKpiStripProps {
  isDark: boolean;
  funnel: VisitorFunnelSummary | null;
}

export const VisitorKpiStrip = React.memo(({ isDark, funnel }: VisitorKpiStripProps) => {
  const t = useTranslations("analytics");
  const ctaSessionsLabel = useLocale().startsWith("es") ? "Sesiones con CTA" : "Sessions with CTA";
  const regValue = (funnel?.session_registrations ?? 0) > 0
    ? `${funnel?.registrations ?? 0} (${(funnel?.registration_rate ?? 0).toFixed(1)}%)`
    : String(funnel?.registrations ?? 0);
  const cards = [
    { key: "unique", label: t("visitors_kpi_unique"), value: String(funnel?.unique_visitors ?? 0), icon: Users, accent: "text-cyan-400" },
    { key: "sessions", label: t("visitors_kpi_sessions"), value: String(funnel?.total_sessions ?? 0), icon: Pulse, accent: "text-emerald-400" },
    { key: "dwell", label: t("visitors_kpi_dwell"), value: `${Math.round(funnel?.avg_dwell_seconds ?? 0)}s`, icon: Clock, accent: "text-indigo-400" },
    { key: "scroll", label: t("visitors_kpi_scroll"), value: `${Math.round(funnel?.avg_scroll_pct ?? 0)}%`, icon: ArrowsDownUp, accent: "text-amber-400" },
    { key: "cta", label: ctaSessionsLabel, value: `${funnel?.cta_clicks ?? 0} (${(funnel?.cta_conversion_rate ?? 0).toFixed(1)}%)`, icon: CursorClick, accent: "text-fuchsia-400" },
    { key: "regs", label: t("visitors_kpi_registrations"), value: regValue, icon: UserPlus, accent: "text-teal-400" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 shrink-0">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.key} className={`rounded-xl px-3 py-2.5 border ${isDark ? "bg-white/[0.03] border-white/10" : "bg-white border-gray-200 shadow-sm"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDark ? "text-gray-400" : "text-gray-500"}`}>{card.label}</span>
              <Icon className={`w-3.5 h-3.5 shrink-0 ${card.accent}`} />
            </div>
            <p className={`mt-1 text-base font-black tracking-tight truncate ${isDark ? "text-white" : "text-gray-900"}`}>{card.value}</p>
          </div>
        );
      })}
    </div>
  );
});

VisitorKpiStrip.displayName = "VisitorKpiStrip";
