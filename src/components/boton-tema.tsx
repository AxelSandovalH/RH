"use client";

import { Moon, Sun } from "lucide-react";
import { cambiarTema, useTema } from "@/lib/prototipo/tema";

export function BotonTema({ className = "" }: { className?: string }) {
  const claro = useTema() === "claro", Icono = claro ? Moon : Sun;
  return (
    <button type="button" onClick={cambiarTema} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm text-neutral-400 hover:bg-white/5 hover:text-neutral-100 ${className}`}>
      <Icono size={18} aria-hidden />
      {claro ? "Cambiar a tema oscuro" : "Cambiar a tema claro"}
    </button>
  );
}
