"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";

const SUAVIDAD = 0.12; // fracción de lo que falta que la página recorre en cada cuadro (más alto, más seco)
const LECTURA = 0.32; // multiplicador de la rueda mientras se lee un texto del hero (`data-lentos`)

/** ¿Está esta posición dentro de un tramo de lectura del hero? */
function enLectura(y: number) {
  return (document.documentElement.dataset.lentos?.split(",") ?? []).some((zona) => {
    const [a, b] = zona.split(":").map(Number);
    return y >= a && y <= b;
  });
}

/**
 * Scroll suave con Lenis, sincronizado con GSAP ScrollTrigger (un solo reloj: el ticker de GSAP).
 * Lenis mueve la página con `scrollTo`, así que el resto de la landing sigue leyendo el scroll normal.
 * Por los tramos que marque `data-lentos` la rueda avanza más despacio. El táctil y el teclado siguen
 * siendo los del navegador, y las cajas con su propio scroll (chat, agenda) lo conservan.
 * Lenis se desactiva solo con "reducir movimiento".
 */
export function ScrollSuave() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: SUAVIDAD, allowNestedScroll: true, anchors: { offset: -64 } });
    lenis.on("scroll", () => {
      lenis.options.wheelMultiplier = enLectura(lenis.targetScroll) ? LECTURA : 1;
      ScrollTrigger.update();
    });
    const paso = (tiempo: number) => lenis.raf(tiempo * 1000);
    gsap.ticker.add(paso);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(paso);
      lenis.destroy();
    };
  }, []);
  return null;
}
