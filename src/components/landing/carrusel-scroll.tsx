"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const TRAMO = 110; // svh de scroll por cada cambio de lámina
const REPOSO = 0.2; // parte de cada tramo, al inicio y al final, en la que la lámina casi no se mueve
const CAIDA = 40; // % de su alto que baja la lámina mientras sale por la izquierda
const FORMATO = 4 / 5; // ancho/alto común de los videos: todas las láminas miden lo mismo

type Lamina = {
  src: string;
  poster: string;
  descripcion: string;
  encuadre: string; // qué parte del video queda a la vista al recortarlo (object-position)
  contenido: ReactNode;
  puntos?: string[];
};

const suavizar = (n: number) => {
  const x = Math.min(1, Math.max(0, n));
  return x * x * (3 - 2 * x);
};

/** Video en loop sin audio ni controles, a la medida de su columna: corre mientras está en pantalla. */
function VideoSolo({ src, poster, descripcion, encuadre }: Omit<Lamina, "contenido" | "puntos">) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current!;
    const observador = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    });
    observador.observe(video);
    return () => observador.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-label={descripcion}
      // Si el teléfono bloquea el arranque automático (ahorro de batería), un toque lo inicia.
      onClick={(e) => void e.currentTarget.play().catch(() => {})}
      className="block rounded-2xl border border-white/10 object-cover"
      style={{ aspectRatio: FORMATO, width: `min(100cqw, 100cqh * ${FORMATO})`, objectPosition: encuadre }}
    />
  );
}

/**
 * Carrusel a pantalla completa que avanza con el scroll: cada lámina (video 60%, texto 40%) sale por
 * la izquierda bajando mientras la siguiente entra por la derecha. Los puntos de la lista aparecen
 * uno a uno cuando su lámina queda al frente.
 */
export function CarruselScroll({ id, etiqueta, laminas }: { id: string; etiqueta: string; laminas: Lamina[] }) {
  const seccion = useRef<HTMLElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [activa, setActiva] = useState(0);
  const cambios = laminas.length - 1;

  useEffect(() => {
    function mover() {
      const s = seccion.current!;
      const c = caja.current!;
      // Lo que la caja fija ha bajado dentro de su sección, medido en láminas.
      const libre = s.offsetHeight - c.offsetHeight;
      const bajado = c.getBoundingClientRect().top - s.getBoundingClientRect().top;
      const x = Math.min(1, Math.max(0, bajado / libre)) * cambios;
      const i = Math.min(cambios - 1, Math.floor(x));
      const t = x - i;
      // Sigue al scroll en todo momento, con casi todo el viaje en la parte central del tramo.
      const paso = i + 0.08 * t + 0.92 * suavizar((t - REPOSO) / (1 - 2 * REPOSO));
      [...c.children].forEach((hijo, n) => {
        const lamina = hijo as HTMLElement;
        const d = n - paso; // 0 al frente, positivo esperando a la derecha, negativo ya saliendo
        const lejos = Math.min(1, Math.abs(d));
        lamina.style.transform = `translate3d(${d * 100}%, ${d < 0 ? lejos * CAIDA : 0}%, 0)`;
        lamina.style.opacity = String(1 - lejos * (d < 0 ? 0.85 : 0.5));
        lamina.style.visibility = lejos < 1 ? "visible" : "hidden";
      });
      setActiva(Math.round(paso));
    }
    const cuadro = requestAnimationFrame(mover);
    const eventos = ["scroll", "scrollsuave", "resize"];
    eventos.forEach((e) => window.addEventListener(e, mover, { passive: true }));
    return () => {
      cancelAnimationFrame(cuadro);
      eventos.forEach((e) => window.removeEventListener(e, mover));
    };
  }, [cambios]);

  return (
    <section ref={seccion} id={id} aria-label={etiqueta} className="scroll-mt-16" style={{ height: `calc(100svh - 4rem + ${cambios * TRAMO}svh)` }}>
      <div ref={caja} className="sticky top-16 h-[calc(100svh-4rem)] overflow-clip">
        {laminas.map(({ contenido, puntos, ...video }, n) => (
          <article
            key={video.src}
            inert={n !== activa}
            data-activa={n === activa || undefined}
            className="group/lamina absolute inset-0 will-change-transform"
            // Posición previa a medir: sólo la primera a la vista.
            style={n ? { visibility: "hidden" } : undefined}
          >
            <div className="mx-auto flex h-full max-w-7xl flex-col gap-5 px-4 py-4 md:grid md:grid-cols-[3fr_2fr] md:grid-rows-[100%] md:items-center md:gap-12 md:px-8 md:py-8">
              <div className="grid min-h-0 flex-1 place-items-center [container-type:size] md:h-full">
                <VideoSolo {...video} />
              </div>
              <div className="h-[19.5rem] shrink-0 md:h-auto md:max-w-md">
                {contenido}
                {puntos && (
                  <ul className="mt-3 flex flex-col gap-1.5 text-[0.8125rem] md:mt-8 md:gap-4 md:text-base">
                    {puntos.map((p, j) => (
                      <li
                        key={p}
                        className="flex translate-x-4 gap-3 opacity-0 max-md:nth-last-[-n+2]:pr-14 transition-[opacity,translate] duration-500 ease-out group-data-activa/lamina:translate-x-0 group-data-activa/lamina:opacity-100 motion-reduce:transition-none"
                        style={{ transitionDelay: `${150 + j * 130}ms` }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-400 md:mt-1">
                          <path
                            d="M20 6 9 17l-5-5"
                            pathLength={1}
                            className="transition-[stroke-dashoffset] duration-500 [stroke-dasharray:1] [stroke-dashoffset:1] group-data-activa/lamina:[stroke-dashoffset:0]"
                            style={{ transitionDelay: `${350 + j * 130}ms` }}
                          />
                        </svg>
                        {p}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
