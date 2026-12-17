"use client";

import React from "react";
import { Terminal } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import type { VisitorHistoryKind, VisitorHistoryResponse } from "@/features/analytics/api/analytics.api";

const formatClock = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString([], { month: "2-digit", day: "2-digit" });

interface HistoryProps {
  isDark: boolean;
  history: VisitorHistoryResponse | null;
  retryHistory?: () => void;
  historyLoading: boolean;
  loadOlder?: () => void;
  loadingOlder: boolean;
  view: VisitorHistoryKind;
  setView: (view: VisitorHistoryKind) => void;
  period: string;
  setPeriod: (period: string) => void;
}

export const VisitorHistoryTerminal = React.memo(({
  isDark, history, historyLoading, retryHistory, loadOlder, loadingOlder, view, setView, period, setPeriod,
}: HistoryProps) => {
  const t = useTranslations("analytics");
  const spanish = useLocale().startsWith("es");
  const furthestLabel = spanish ? "Sección más avanzada" : "Furthest section";
  const sessions = history?.sessions ?? [];
  const regs = history?.recent_registrations ?? [];
  const events = history?.recent_events ?? [];

  return (
    <div className={`h-full min-h-0 flex flex-col rounded-xl overflow-hidden shadow-2xl border ${isDark ? "bg-[#050505] border-white/10" : "bg-[#15171c] border-gray-800"}`}>
      <div className="h-10 bg-[#1a1a1a] px-4 shrink-0 border-b border-white/5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-gray-400 truncate">
          <Terminal className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span className="truncate">{t("visitors_prompt")}</span>
        </div>
        <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-lg shrink-0">
          {(["sessions", "registrations", "events"] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => setView(tab)} className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors ${view === tab ? "bg-cyan-500 text-white" : "text-gray-400 hover:text-white"}`}>
              {t(tab === "sessions" ? "visitors_history_sessions" : tab === "registrations" ? "visitors_history_registrations" : "visitors_history_events")}
            </button>
          ))}
        </div>
      </div>

      <select aria-label={spanish ? "Periodo del historial" : "History range"} value={period}
        onChange={(event) => setPeriod(event.target.value)}
        className="mx-3 mt-2 self-start rounded bg-zinc-800 px-2 py-1 text-xs text-gray-200">
        <option value="all">{spanish ? "Todo el historial" : "All history"}</option>
        <option value="day">{t("visitors_period_day")}</option>
        <option value="week">{t("visitors_period_week")}</option>
        <option value="month">{t("visitors_period_month")}</option>
      </select>
      {retryHistory && (
        <div role="alert" className="mx-3 mt-2 flex items-center justify-between gap-2 text-xs text-amber-300">
          {spanish ? "No se pudo cargar el historial." : "Could not load history."}
          <button type="button" className="underline" onClick={retryHistory}>
            {spanish ? "Reintentar" : "Retry"}
          </button>
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 font-mono text-[11px] space-y-1.5 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        {historyLoading ? <p role="status" className="text-gray-400">{t("visitors_loading")}</p>
          : !history && retryHistory ? null : view === "sessions" ? (
          sessions.length === 0 ? <p className="text-gray-500 text-center py-8">{t("visitors_no_data")}</p> : sessions.map((s) => (
            <div key={s.session_id} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 rounded bg-white/[0.02] hover:bg-white/[0.05]">
              <span className="text-gray-500 shrink-0">[{formatClock(s.last_seen_at)}]</span>
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold shrink-0">{s.country_code || "??"}{s.city ? `·${s.city}` : ""}</span>
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-bold shrink-0">{s.source}</span>
              <span className="text-gray-200 font-semibold truncate">{s.surface}{s.current_path}</span>
              <span className="text-gray-500 shrink-0">{s.device_type}</span>
              <span className="text-amber-400 font-bold shrink-0">{furthestLabel}: #{s.furthest_section || t("visitors_no_section")} ({s.max_scroll_pct}%)</span>
              <span className="text-emerald-400 shrink-0">{s.dwell_seconds}s</span>
              {s.registered && <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold shrink-0">{s.user_email || t("visitors_registered_badge")}</span>}
              {s.cta_clicked && <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 shrink-0">{s.last_cta}</span>}
            </div>
          ))
        ) : view === "registrations" ? (
          regs.length === 0 ? <p className="text-gray-500 text-center py-8">{t("visitors_no_registrations")}</p> : regs.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 rounded bg-emerald-500/[0.05] border border-emerald-500/15">
              <span className="text-gray-400 shrink-0">[{formatShortDate(r.created_at)} {formatClock(r.created_at)}]</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold shrink-0">{t("visitors_registered_badge")}</span>
              <span className="text-white font-semibold">{r.email}</span>
              {r.display_name && <span className="text-gray-400">({r.display_name})</span>}
              {(r.country_code || r.city) && <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">{r.country_code || "??"}{r.city ? `·${r.city}` : ""}</span>}
              <span className="text-cyan-300">{r.source}{r.surface ? ` · ${r.surface}` : ""}</span>
            </div>
          ))
        ) : events.length === 0 ? <p className="text-gray-500 text-center py-8">{t("visitors_no_data")}</p> : events.map((ev) => (
          <div key={ev.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-white/[0.04]">
            <span className="text-gray-500 shrink-0">[{formatClock(ev.created_at)}]</span>
            <span className="text-emerald-400 font-bold uppercase shrink-0">[{ev.event_type}]</span>
            <span className="text-gray-300 truncate">{ev.surface}{ev.path}</span>
            {ev.section_id && <span className="text-cyan-400 shrink-0">#{ev.section_id}</span>}
            {ev.dwell_ms > 0 && <span className="text-gray-400 shrink-0">{Math.round(ev.dwell_ms / 1000)}s</span>}
            {ev.cta_name && <span className="text-fuchsia-300 shrink-0">{ev.cta_name}</span>}
          </div>
        ))}
        {loadOlder && !retryHistory && (
          <button type="button" disabled={loadingOlder} onClick={loadOlder}
            className="w-full rounded bg-white/5 py-2 text-cyan-300 hover:bg-white/10 disabled:opacity-50">
            {loadingOlder ? t("visitors_loading") : spanish ? "Cargar anteriores" : "Load older"}
          </button>
        )}
      </div>
    </div>
  );
});

VisitorHistoryTerminal.displayName = "VisitorHistoryTerminal";
