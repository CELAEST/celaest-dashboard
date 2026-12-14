"use client";

import React from "react";
import { Funnel, GlobeHemisphereWest } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type { VisitorFunnelSummary } from "@/features/analytics/api/analytics.api";

interface VisitorFunnelCardProps {
  isDark: boolean;
  funnel: VisitorFunnelSummary | null;
}

export const VisitorFunnelCard = React.memo(({ isDark, funnel }: VisitorFunnelCardProps) => {
  const t = useTranslations("analytics");
  const steps = funnel?.steps ?? [];
  const sources = funnel?.top_sources ?? [];

  return (
    <div className={`h-full min-h-0 flex flex-col rounded-xl border overflow-hidden ${isDark ? "bg-white/[0.03] border-white/10" : "bg-white border-gray-200 shadow-sm"}`}>
      <div className={`px-4 py-3 border-b shrink-0 flex items-center gap-2 ${isDark ? "border-white/10" : "border-gray-100"}`}>
        <Funnel className="w-4 h-4 text-cyan-400 shrink-0" />
        <div className="min-w-0">
          <h3 className={`text-xs font-black uppercase tracking-wider truncate ${isDark ? "text-white" : "text-gray-900"}`}>{t("visitors_funnel_title")}</h3>
          <p className={`text-[10px] truncate ${isDark ? "text-gray-400" : "text-gray-500"}`}>{t("visitors_funnel_subtitle")}</p>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        {steps.length === 0 ? (
          <p className={`text-xs text-center py-8 ${isDark ? "text-gray-500" : "text-gray-400"}`}>{t("visitors_no_data")}</p>
        ) : (
          steps.map((step) => (
            <div key={step.section_id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`font-mono font-bold truncate ${isDark ? "text-gray-200" : "text-gray-800"}`}>#{step.section_id}</span>
                <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono">
                  <span className="text-cyan-400">{t("visitors_reached_pct", { pct: step.reach_pct.toFixed(0) })}</span>
                  {step.stopped_here_count > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold">
                      {t("visitors_stopped_here", { count: step.stopped_here_count, pct: step.stopped_here_pct.toFixed(0) })}
                    </span>
                  )}
                </div>
              </div>
              <div className={`h-2 rounded-full overflow-hidden ${isDark ? "bg-white/5" : "bg-gray-100"}`}>
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all duration-300" style={{ width: `${Math.max(4, Math.min(100, step.reach_pct))}%` }} />
              </div>
              <div className={`flex justify-between text-[10px] font-mono ${isDark ? "text-gray-500" : "text-gray-400"}`}>
                <span>{t("visitors_avg_dwell", { seconds: step.avg_dwell_seconds.toFixed(1) })}</span>
                <span>{step.sessions_reached} / {funnel?.total_sessions ?? 0}</span>
              </div>
            </div>
          ))
        )}

        {sources.length > 0 && (
          <div className={`pt-3 border-t ${isDark ? "border-white/10" : "border-gray-100"}`}>
            <div className="flex items-center gap-1.5 mb-2">
              <GlobeHemisphereWest className="w-3.5 h-3.5 text-emerald-400" />
              <span className={`text-[10px] font-black uppercase tracking-wider ${isDark ? "text-gray-400" : "text-gray-500"}`}>{t("visitors_sources_title")}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sources.map((src) => (
                <span key={src.source} className={`px-2 py-1 rounded-lg text-[10px] font-mono border ${isDark ? "bg-white/5 border-white/10 text-gray-300" : "bg-gray-50 border-gray-200 text-gray-700"}`}>
                  {src.source} · {src.sessions}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

VisitorFunnelCard.displayName = "VisitorFunnelCard";
