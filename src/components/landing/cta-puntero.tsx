"use client";

import { useEffect } from "react";
import "./cta.css";

const FUERZA = 0.14; // cuánto se acerca el botón al puntero (fracción de su distancia al centro)
const MAXIMO = 7; // px

/** Anima todos los botones `[data-cta]`: con el puntero encima se desplazan hacia él y el brillo lo sigue. */
export function CtaPuntero() {
  useEffect(() => {
    let actual: HTMLElement | null = null;
    const soltar = () => {
      actual?.style.removeProperty("--tx");
      actual?.style.removeProperty("--ty");
      actual = null;
    };
    function mover(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-cta]") : null;
      if (el !== actual) soltar();
      if (!el) return;
      actual = el;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const limitar = (n: number) => Math.max(-MAXIMO, Math.min(MAXIMO, n));
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      el.style.setProperty("--tx", `${limitar((x - r.width / 2) * FUERZA)}px`);
      el.style.setProperty("--ty", `${limitar((y - r.height / 2) * FUERZA)}px`);
    }
    document.addEventListener("pointermove", mover, { passive: true });
    document.addEventListener("pointerleave", soltar);
    window.addEventListener("blur", soltar);
    return () => {
      document.removeEventListener("pointermove", mover);
      document.removeEventListener("pointerleave", soltar);
      window.removeEventListener("blur", soltar);
    };
  }, []);
  return null;
}
