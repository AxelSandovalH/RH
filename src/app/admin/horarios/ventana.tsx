"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Ventana centrada en computadora y hoja desde abajo en celular. `pie` se queda fijo. */
export function Ventana({ titulo, detalle, etiqueta, celular, cerrar, pie, children }: { titulo: string; detalle: string; etiqueta: string; celular?: boolean; cerrar: () => void; pie: React.ReactNode; children: React.ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { caja.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className={`fixed inset-0 z-50 flex justify-center bg-black/70 ${celular ? "items-end" : "items-end sm:items-center sm:p-6"}`} onClick={(ev) => { if (ev.target === ev.currentTarget) cerrar(); }}>
      <div ref={caja} role="dialog" aria-modal="true" aria-label={etiqueta} tabIndex={-1} onKeyDown={(ev) => { if (ev.key === "Escape") cerrar(); }}
        className={`flex max-h-[92%] w-full max-w-xl flex-col overflow-hidden border-white/15 bg-[#121212] !outline-none ${celular ? "rounded-t-3xl border-t" : "rounded-t-3xl border-t sm:rounded-3xl sm:border"}`}>
        <div className="flex items-start justify-between gap-3 border-b border-white/10 py-3 pr-3 pl-5">
          <div><h2 className="text-xl font-semibold">{titulo}</h2><p className="text-sm text-neutral-400">{detalle}</p></div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex size-11 cursor-pointer items-center justify-center text-neutral-400"><X size={22} aria-hidden /></button>
        </div>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">{children}</div>
        <div className="border-t border-white/10 p-4">{pie}</div>
      </div>
    </div>
  );
}
