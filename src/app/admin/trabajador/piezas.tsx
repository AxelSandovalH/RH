"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { Destino, EstadoDia, Peticion } from "@/lib/prototipo/tienda";

export type Ir = (d: Destino | "historial" | "datos") => void;

export const H1 = "text-3xl font-semibold tracking-tight";
export const BOTON = "min-h-12 cursor-pointer rounded-xl px-4 font-semibold disabled:cursor-default disabled:opacity-50";
export const VERDE = `${BOTON} bg-emerald-400 text-neutral-950`;
export const BORDE = `${BOTON} border border-white/20 hover:bg-white/5`;
export const CAMPO = "w-full rounded-xl border border-white/25 bg-[#111] px-4 py-3 text-base font-normal";

export const ESTADO_DIA: Record<EstadoDia, { texto: string; color: string }> = {
  completo: { texto: "Completo", color: "text-neutral-400" },
  en_turno: { texto: "En turno", color: "text-emerald-400" },
  sin_salida: { texto: "Falta tu salida", color: "text-amber-300" },
  falta: { texto: "Falta", color: "text-red-400" },
  justificada: { texto: "Falta justificada", color: "text-sky-300" },
  sin_registro: { texto: "Sin registro", color: "text-neutral-400" },
  descanso: { texto: "Descanso", color: "text-neutral-400" },
};

export const ESTADO_PETICION: Record<Peticion["estado"], { texto: string; color: string }> = {
  pendiente: { texto: "En revisión", color: "ambar" },
  aprobada: { texto: "Aprobada", color: "verde" },
  rechazada: { texto: "Rechazada", color: "rojo" },
};

/** Hoja que sube desde abajo, dentro del celular. */
export function Hoja({ titulo, cerrar, children }: { titulo: string; cerrar?: () => void; children: React.ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    caja.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-end bg-black/70">
      <div ref={caja} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}
        onKeyDown={(e) => { if (e.key === "Escape") cerrar?.(); }}
        className="flex max-h-full flex-col gap-4 overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#121212] p-5 pb-8 !outline-none">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{titulo}</h2>
          {cerrar && <button type="button" onClick={cerrar} aria-label="Cerrar" className="-mr-2 flex size-11 cursor-pointer items-center justify-center text-neutral-400"><X size={22} aria-hidden /></button>}
        </div>
        {children}
      </div>
    </div>
  );
}
