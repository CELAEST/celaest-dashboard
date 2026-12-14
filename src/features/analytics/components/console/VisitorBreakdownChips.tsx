"use client";

import React from "react";
import { GlobeHemisphereWest, MapPin, AppWindow } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type { VisitorFunnelSummary } from "@/features/analytics/api/analytics.api";

interface VisitorBreakdownChipsProps {
  isDark: boolean;
  funnel: VisitorFunnelSummary | null;
}

export const VisitorBreakdownChips = React.memo(({ isDark, funnel }: VisitorBreakdownChipsProps) => {
  const t = useTranslations("analytics");
  const countries = funnel?.top_countries ?? [];
  const surfaces = funnel?.surface_breakdown ?? [];
  const sources = funnel?.top_sources ?? [];
  const chipCls = `px-2 py-1 rounded-lg text-[10px] font-mono border ${isDark ? "bg-white/5 border-white/10 text-gray-300" : "bg-gray-50 border-gray-200 text-gray-700"}`;
  const borderCls = isDark ? "border-white/10" : "border-gray-100";
  const hdrCls = `text-[10px] font-black uppercase tracking-wider ${isDark ? "text-gray-400" : "text-gray-500"}`;

  return (
    <>
      {countries.length > 0 && (
        <div className={`pt-3 border-t ${borderCls}`}>
          <div className="flex items-center gap-1.5 mb-2"><MapPin className="w-3.5 h-3.5 text-cyan-400" /><span className={hdrCls}>{t("visitors_countries_title")}</span></div>
          <div className="flex flex-wrap gap-1.5">
            {countries.map((c) => (
              <span key={c.country_code} className={chipCls}>
                {c.country_code === "??" ? t("visitors_country_unknown") : c.country_code} · {c.sessions} ({c.pct.toFixed(0)}%)
              </span>
            ))}
          </div>
        </div>
      )}
      {surfaces.length > 0 && (
        <div className={`pt-3 border-t ${borderCls}`}>
          <div className="flex items-center gap-1.5 mb-2"><AppWindow className="w-3.5 h-3.5 text-indigo-400" /><span className={hdrCls}>{t("visitors_surfaces_title")}</span></div>
          <div className="flex flex-wrap gap-1.5">
            {surfaces.map((s) => (
              <span key={s.surface} className={chipCls}>{s.surface} · {s.sessions}{s.registrations > 0 ? ` · +${s.registrations}` : ""}</span>
            ))}
          </div>
        </div>
      )}
      {sources.length > 0 && (
        <div className={`pt-3 border-t ${borderCls}`}>
          <div className="flex items-center gap-1.5 mb-2"><GlobeHemisphereWest className="w-3.5 h-3.5 text-emerald-400" /><span className={hdrCls}>{t("visitors_sources_title")}</span></div>
          <div className="flex flex-wrap gap-1.5">
            {sources.map((src) => (<span key={src.source} className={chipCls}>{src.source} · {src.sessions}</span>))}
          </div>
        </div>
      )}
    </>
  );
});

VisitorBreakdownChips.displayName = "VisitorBreakdownChips";
