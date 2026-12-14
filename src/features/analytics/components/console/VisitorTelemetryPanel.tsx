"use client";

import React from "react";
import { ArrowsClockwise, ShieldCheck, Trash } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { setOwnerOptOut } from "@/lib/analytics";
import { useVisitorTelemetry } from "@/features/analytics/hooks/useVisitorTelemetry";
import { VisitorKpiStrip } from "./VisitorKpiStrip";
import { VisitorFunnelCard } from "./VisitorFunnelCard";
import { VisitorHistoryTerminal } from "./VisitorHistoryTerminal";

export const VisitorTelemetryPanel = React.memo(({ isDark }: { isDark: boolean }) => {
  const t = useTranslations("analytics");
  const [period, setPeriod] = React.useState<"day" | "week" | "month">("week");
  const [surface, setSurface] = React.useState("all");
  const { funnel, history, isLoading, isFetching, clearSessions, isClearing, refresh } = useVisitorTelemetry(period, surface);

  React.useEffect(() => { setOwnerOptOut(true); }, []);

  const surfaceOptions = React.useMemo(
    () => ["all", ...(funnel?.available_surfaces ?? []).filter((s) => s !== "all")],
    [funnel?.available_surfaces],
  );

  const handleClear = async () => {
    if (window.confirm(t("visitors_clear_confirm"))) {
      await clearSessions();
    }
  };

  return (
    <div className="h-full w-full flex flex-col min-h-0 gap-3 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className={`flex items-center p-1 rounded-lg ${isDark ? "bg-white/5" : "bg-gray-100"}`}>
            {(["day", "week", "month"] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPeriod(p)} className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors ${period === p ? "bg-cyan-500 text-white" : isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
                {t(p === "day" ? "visitors_period_day" : p === "week" ? "visitors_period_week" : "visitors_period_month")}
              </button>
            ))}
          </div>
          <div className={`flex items-center p-1 rounded-lg overflow-x-auto max-w-full ${isDark ? "bg-white/5" : "bg-gray-100"}`}>
            {surfaceOptions.map((opt) => (
              <button key={opt} type="button" onClick={() => setSurface(opt)} className={`px-2.5 py-1 rounded-md text-[10px] font-mono transition-colors shrink-0 ${surface === opt ? "bg-indigo-500 text-white font-bold" : isDark ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
                {opt === "all" ? t("visitors_surface_all") : opt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />{t("visitors_owner_excluded")}
          </span>
          <button type="button" disabled={isClearing} onClick={handleClear} className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors ${isDark ? "bg-white/5 border-white/10 text-amber-300 hover:bg-amber-500/15" : "bg-white border-gray-200 text-amber-700 hover:bg-amber-50"}`}>
            <Trash className="w-3.5 h-3.5" />{t("visitors_clear_sessions")}
          </button>
          <button type="button" onClick={refresh} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors ${isDark ? "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10" : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"}`}>
            <ArrowsClockwise className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-cyan-400" : ""}`} />{t("visitors_refresh")}
          </button>
        </div>
      </div>

      <VisitorKpiStrip isDark={isDark} funnel={funnel} />

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {isLoading && !funnel ? (
          <div className={`lg:col-span-12 flex items-center justify-center text-xs font-mono ${isDark ? "text-gray-400" : "text-gray-500"}`}>{t("visitors_loading")}</div>
        ) : (
          <>
            <div className="lg:col-span-5 h-full min-h-0"><VisitorFunnelCard isDark={isDark} funnel={funnel} /></div>
            <div className="lg:col-span-7 h-full min-h-0"><VisitorHistoryTerminal isDark={isDark} history={history} /></div>
          </>
        )}
      </div>
    </div>
  );
});

VisitorTelemetryPanel.displayName = "VisitorTelemetryPanel";
