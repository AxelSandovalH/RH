"use client";

import { useEffect, useSyncExternalStore } from "react";
import "./tema.css";

type Tema = "oscuro" | "claro";
const CLAVE = "xayac-tema";
const oyentes = new Set<() => void>();
let tema: Tema | null = null;

function leer(): Tema {
  if (!tema) {
    try {
      tema = localStorage.getItem(CLAVE) === "claro" ? "claro" : "oscuro";
    } catch {
      tema = "oscuro";
    }
  }
  return tema;
}

export function cambiarTema() {
  tema = leer() === "claro" ? "oscuro" : "claro";
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // sin almacenamiento, dura lo que la página abierta
  }
  oyentes.forEach((f) => f());
}

/** El tema elegido en este navegador; oscuro si no se ha tocado. */
export const useTema = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, leer, () => "oscuro" as Tema);

/** Lo aplica mientras el panel está abierto; la landing y el resto del sitio siguen como están. */
export function useAplicarTema(activo: boolean) {
  const actual = useTema();
  useEffect(() => {
    if (!activo || actual !== "claro") return;
    document.documentElement.dataset.tema = "claro";
    return () => { delete document.documentElement.dataset.tema; };
  }, [activo, actual]);
}
