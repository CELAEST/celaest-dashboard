"use client";

import React from "react";
import { ArrowClockwise, ArrowSquareOut, LockKey, WarningCircle, X } from "@phosphor-icons/react";
import type { AutoTrialState } from "../../hooks/useAutoTrialLaunch";

interface AutoTrialStatusModalProps {
  state: AutoTrialState;
  onClose: () => void;
  onRetry: () => void;
  onActivatePaid: () => void;
}

export const AutoTrialStatusModal: React.FC<AutoTrialStatusModalProps> = ({
  state,
  onClose,
  onRetry,
  onActivatePaid,
}) => {
  if (state.kind === "idle" || state.kind === "launching") return null;
  const isExpired = state.kind === "already_used";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[440px] rounded-t-[22px] sm:rounded-[18px] bg-[#09090b] border border-white/[0.1] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-amber-400">
            {isExpired ? <LockKey size={14} weight="fill" /> : <WarningCircle size={14} weight="fill" />}
            {isExpired ? "Prueba finalizada" : state.code === "unauthorized" ? "Sesión expirada" : "Error de conexión"}
          </span>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="text-zinc-500 hover:text-white cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-white tracking-tight">
            {isExpired ? "Tu prueba gratuita de 15 días ya fue utilizada" : state.code === "unauthorized" ? "Sesión expirada" : "No pudimos activar tu prueba"}
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {isExpired
              ? "Esta cuenta ya disfrutó los 15 días gratis de CELAEST Lingua. Activa tu licencia completa para desbloquear Interview, Reading, Writing Studio e IA en la nube."
              : state.message}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {isExpired ? (
            <>
              <button type="button" onClick={onActivatePaid} className="w-full h-11 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer">
                <span>Activar CELAEST Lingua · COP $28.000/mes ($7 USD)</span>
              </button>
              <button
                type="button"
                onClick={() => state.freeLaunchUrl && window.location.assign(state.freeLaunchUrl)}
                className="w-full h-10 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-zinc-300 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Entrar al modo gratuito limitado</span>
                <ArrowSquareOut size={13} />
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onRetry} className="w-full h-11 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer">
                <ArrowClockwise size={15} weight="bold" />
                <span>Reintentar activación</span>
              </button>
              <button type="button" onClick={onClose} className="w-full h-10 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-zinc-300 text-xs font-medium cursor-pointer">
                Ir al catálogo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
