"use client";

import React from "react";
import { Terminal } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type { VisitorHistoryResponse } from "@/features/analytics/api/analytics.api";

interface VisitorHistoryTerminalProps {
  isDark: boolean;
  history: VisitorHistoryResponse | null;
}

const formatClock = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const VisitorHistoryTerminal = React.memo(({ isDark, history }: VisitorHistoryTerminalProps) => {
  const t = useTranslations("analytics");
  const [view, setView] = React.useState<"sessions" | "events">("sessions");
  const sessions = history?.sessions ?? [];
  const events = history?.recent_events ?? [];

  return (
    <div className={`h-full min-h-0 flex flex-col rounded-xl overflow-hidden shadow-2xl border ${isDark ? "bg-[#050505] border-white/10" : "bg-[#15171c] border-gray-800"}`}>
      <div className="h-10 bg-[#1a1a1a] px-4 shrink-0 border-b border-white/5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-gray-400 truncate">
          <Terminal className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span className="truncate">{t("visitors_prompt")}</span>
        </div>
        <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-lg shrink-0">
          {(["sessions", "events"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setView(tab)}
              className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors ${view === tab ? "bg-cyan-500 text-white" : "text-gray-400 hover:text-white"}`}
            >
              {t(tab === "sessions" ? "visitors_history_sessions" : "visitors_history_events")}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 font-mono text-[11px] space-y-1.5 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        {view === "sessions" ? (
          sessions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">{t("visitors_no_data")}</p>
          ) : (
            sessions.map((s) => (
              <div key={s.session_id} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 rounded bg-white/[0.02] hover:bg-white/[0.05]">
                <span className="text-gray-500 shrink-0">[{formatClock(s.last_seen_at)}]</span>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-bold shrink-0">{s.source}</span>
                <span className="text-gray-200 font-semibold truncate">{s.surface}{s.current_path}</span>
                <span className="text-gray-500 shrink-0">{s.device_type}{s.country_code ? `·${s.country_code}` : ""}</span>
                <span className="text-amber-400 font-bold shrink-0">{t("visitors_stopped_at")}: #{s.furthest_section || t("visitors_no_section")} ({s.max_scroll_pct}%)</span>
                <span className="text-emerald-400 shrink-0">{s.dwell_seconds}s</span>
                {s.cta_clicked && <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 shrink-0">{s.last_cta}</span>}
              </div>
            ))
          )
        ) : events.length === 0 ? (
          <p className="text-gray-500 text-center py-8">{t("visitors_no_data")}</p>
        ) : (
          events.map((ev) => (
            <div key={ev.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-white/[0.04]">
              <span className="text-gray-500 shrink-0">[{formatClock(ev.created_at)}]</span>
              <span className="text-emerald-400 font-bold uppercase shrink-0">[{ev.event_type}]</span>
              <span className="text-gray-300 truncate">{ev.surface}{ev.path}</span>
              {ev.section_id && <span className="text-cyan-400 shrink-0">#{ev.section_id}</span>}
              {ev.dwell_ms > 0 && <span className="text-gray-400 shrink-0">{Math.round(ev.dwell_ms / 1000)}s</span>}
              {ev.cta_name && <span className="text-fuchsia-300 shrink-0">{ev.cta_name}</span>}
            </div>
          ))
        )}
      </div>
    </div>
  );
});

VisitorHistoryTerminal.displayName = "VisitorHistoryTerminal";
