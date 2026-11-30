"use client";

import { useEffect } from "react";

const INERCIA = 110; // ms que tarda la página en recorrer cerca de dos tercios de lo pedido

/** ¿Hay entre el elemento y la página una caja con su propio scroll (como el chat)? */
function conScrollPropio(el: Element | null) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

/**
 * Scroll con inercia para la rueda del ratón: en vez de saltar por pasos, la página se desliza.
 * El táctil, el teclado y la barra siguen siendo los del navegador. Se omite con "reducir movimiento".
 */
export function ScrollSuave() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let meta = 0;
    let actual = 0;
    let puesto = 0; // dónde quedó la página en el último paso
    let antes = 0;
    let cuadro = 0;

    function paso(ahora: number) {
      // Si algo más movió la página (teclado, barra, un enlace), se le cede el control.
      if (Math.abs(window.scrollY - puesto) > 2) {
        cuadro = 0;
        return;
      }
      const dt = Math.min(64, Math.max(0, ahora - antes));
      antes = ahora;
      actual += (meta - actual) * (1 - Math.exp(-dt / INERCIA));
      const llego = Math.abs(meta - actual) < 0.5;
      window.scrollTo({ top: llego ? meta : actual, behavior: "instant" });
      puesto = window.scrollY;
      cuadro = llego ? 0 : requestAnimationFrame(paso);
    }

    function alGirar(e: WheelEvent) {
      // Zoom con Ctrl y desplazamiento horizontal: sin cambios.
      if (document.body.style.overflow === "hidden") return; // hay una ventana encima
      if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (conScrollPropio(e.target as Element)) return;
      e.preventDefault();
      const unidad = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (!cuadro) {
        meta = actual = puesto = window.scrollY;
        antes = performance.now();
        cuadro = requestAnimationFrame(paso);
      }
      const tope = document.documentElement.scrollHeight - window.innerHeight;
      meta = Math.min(tope, Math.max(0, meta + e.deltaY * unidad));
    }

    window.addEventListener("wheel", alGirar, { passive: false });
    return () => {
      window.removeEventListener("wheel", alGirar);
      cancelAnimationFrame(cuadro);
    };
  }, []);
  return null;
}
