"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CELULAR } from "./cuadros-celular";

const TRAMO = 110; // svh de scroll por cada cambio de lámina
const REPOSO = 0.2; // parte de cada tramo, al inicio y al final, en la que la lámina casi no se mueve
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
    <div
      className="overflow-hidden rounded-2xl border border-white/10"
      style={{ aspectRatio: FORMATO, width: `min(100cqw, 100cqh * ${FORMATO})` }}
    >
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
        className="block size-full object-cover"
        style={{ objectPosition: encuadre }}
      />
    </div>
  );
}

/**
 * Carrusel a pantalla completa que avanza con el scroll en diagonal: el contenido se desliza hacia la
 * izquierda y hacia arriba a la vez, y cada lámina (video 60%, texto 40%) nace desde abajo a la derecha.
 * Los puntos de la lista aparecen
 * uno a uno cuando su lámina queda al frente.
 * En celular no hay carrusel: las láminas van una debajo de otra, con el scroll normal, y cada una
 * aparece al asomarse.
 */
export function CarruselScroll({ id, etiqueta, laminas }: { id: string; etiqueta: string; laminas: Lamina[] }) {
  const seccion = useRef<HTMLElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [activa, setActiva] = useState(0);
  const [vista, setVista] = useState<number | null>(null); // celular: la última lámina que ya asomó
  const cambios = laminas.length - 1;

  useEffect(() => {
    if (window.matchMedia(CELULAR).matches) {
      const hijos = [...caja.current!.children];
      const asoma = new IntersectionObserver(
        (entradas) => {
          const hasta = Math.max(0, ...entradas.filter((e) => e.isIntersecting).map((e) => hijos.indexOf(e.target)));
          setVista((v) => Math.max(v ?? 0, hasta));
        },
        { rootMargin: "0px 0px -18% 0px" },
      );
      hijos.forEach((h) => asoma.observe(h));
      return () => asoma.disconnect();
    }
    function mover() {
      const s = seccion.current!;
      const c = caja.current!;
      // Lo que la caja fija ha bajado dentro de su sección, medido en láminas.
      const alto = window.innerHeight;
      // El último tramo (135% de la ventana) queda libre: la sección verde entra cuando la última lámina ya está asentada
      // y el carrusel sigue fijo, sin moverse, hasta que ella lo cubre por completo.
      const total = s.offsetHeight - c.offsetHeight;
      const libre = total - alto * 1.35;
      // La caja tiene transformación: lo que ha bajado se mide con la sección (queda fija a 4rem del borde).
      const arriba = s.getBoundingClientRect().top;
      const bajado = Math.min(total, Math.max(0, parseFloat(getComputedStyle(c).top) - arriba));
      const x = Math.min(1, Math.max(0, bajado / libre)) * cambios;
      const i = Math.min(cambios - 1, Math.floor(x));
      const t = x - i;
      // Sigue al scroll en todo momento, con casi todo el viaje en la parte central del tramo.
      const paso = i + 0.08 * t + 0.92 * suavizar((t - REPOSO) / (1 - 2 * REPOSO));
      // Las láminas van en diagonal (cada una abajo y a la derecha de la anterior) y el scroll recorre
      // esa diagonal: todo el contenido se desliza hacia la izquierda y hacia arriba a la vez. El video y el
      // texto se desplazan un poco más y un poco menos que la lámina, para dar profundidad.
      [...c.children].forEach((hijo, n) => {
        const lamina = hijo as HTMLElement;
        const d = n - paso; // 0 al frente; positivo por llegar (abajo a la derecha), negativo ya pasada
        const lejos = Math.min(1, Math.abs(d));
        lamina.style.transform = `translate3d(${d * 100}%, ${d * 100}%, 0) scale(${1 - 0.06 * lejos})`;
        lamina.style.opacity = String(1 - 0.7 * lejos);
        lamina.style.visibility = lejos < 1 ? "visible" : "hidden";
        const video = lamina.querySelector<HTMLElement>("[data-video]")!;
        const texto = lamina.querySelector<HTMLElement>("[data-texto]")!;
        video.style.transform = `translate3d(${d * 16}%, ${d * 16}%, 0)`;
        texto.style.transform = `translate3d(${-d * 22}%, ${-d * 22}%, 0)`;
      });
      // Mientras la sección verde la cubre, la caja del carrusel se aparta hacia arriba y se achica un poco.
      const salida = Math.min(1, Math.max(0, (2.2 * alto - s.getBoundingClientRect().bottom) / (1.2 * alto)));
      c.style.transform = `translate3d(0, ${-salida * 0.08 * alto}px, 0) scale(${1 - 0.03 * salida})`;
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
    <section ref={seccion} id={id} aria-label={etiqueta} className={`h-(--alto) scroll-mt-16 max-md:pointer-coarse:h-auto`} style={{ "--alto": `calc(235svh - 4rem + ${cambios * TRAMO}svh)` } as CSSProperties}>
      <div ref={caja} className="sticky top-16 h-[calc(100svh-4rem)] overflow-clip max-md:pointer-coarse:static max-md:pointer-coarse:h-auto max-md:pointer-coarse:pb-10">
        {laminas.map(({ contenido, puntos, ...video }, n) => (
          <article
            key={video.src}
            inert={vista === null && n !== activa}
            data-activa={(vista === null ? n === activa : n <= vista) || undefined}
            // Antes de medir, sólo la primera a la vista.
            className={`group/lamina absolute inset-0 will-change-transform max-md:pointer-coarse:relative max-md:pointer-coarse:will-change-auto ${n ? "invisible max-md:pointer-coarse:visible" : ""}`}
          >
            <div className="mx-auto flex h-full max-w-7xl flex-col gap-5 px-4 py-4 md:grid md:grid-cols-[3fr_2fr] md:grid-rows-[100%] md:items-center md:gap-12 md:px-8 md:py-8 max-md:pointer-coarse:h-auto max-md:pointer-coarse:translate-y-8 max-md:pointer-coarse:py-9 max-md:pointer-coarse:opacity-0 max-md:pointer-coarse:transition-[opacity,translate] max-md:pointer-coarse:duration-700 max-md:pointer-coarse:ease-out max-md:pointer-coarse:group-data-activa/lamina:translate-y-0 max-md:pointer-coarse:group-data-activa/lamina:opacity-100 motion-reduce:transition-none">
              <div data-video className="grid min-h-0 flex-1 place-items-center will-change-transform [container-type:size] md:h-full max-md:pointer-coarse:flex-none max-md:pointer-coarse:[container-type:inline-size]">
                <VideoSolo {...video} />
              </div>
              <div data-texto className="h-[16.75rem] shrink-0 will-change-transform max-md:pointer-coarse:h-auto md:h-auto md:max-w-md">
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
