"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import giro from "./giro.json";

// Renders de Blender en public/hero/ con la pantalla recortada (el video va detrás):
// dos fotos en alta (penumbra y final) y la secuencia del giro en giro-suave/000.webp…
// Medidas de las fotos y recorte donde está el equipo en la primera (fracciones).
const IMAGEN = { ancho: 2200, alto: 2718, x0: 0.0155, y0: 0.0052, x1: 0.945, y1: 0.9529 };
// Por cada cuadro, la perspectiva que lleva el video a la pantalla (null: queda de espaldas).
const PANTALLAS: (string | null)[] = giro.pantallas;
const CUADROS = PANTALLAS.length;
// Al volver a renderizar, cambiar el nombre de la carpeta: si no, el navegador puede mostrar cuadros viejos.
const rutaCuadro = (i: number) => `/hero/giro-suave/${String(i).padStart(3, "0")}.webp`;

const SOLAPE_INICIAL = 0.68;     // a qué altura de las letras arranca el equipo
const PENUMBRA_PANTALLA = { inicio: 0.62, final: 0.16 }; // cuánto se oscurece la pantalla
const SOMBRA_FINAL = 0.4;        // parte del fundido de la base que se conserva en la vista final
const ALTO_DISENO = 1184;        // alto del marco de referencia en escritorio
const TRAMO_ANIMADO = 0.88;      // el resto del recorrido deja ver la vista completa
const INERCIA = 90;              // ms que tarda el equipo en alcanzar al scroll (aprox. dos tercios)

const limitar = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Hero con "Xayac" en grande y el checador por encima. Inicia en penumbra, con un acercamiento a la
 * parte superior del equipo; al hacer scroll la escena queda fija mientras el equipo sube, gira 360°,
 * se ilumina y se ve completo. El equipo sigue al scroll con inercia, salvo con "reducir movimiento",
 * que lo mueve directo (muchos teléfonos lo activan solos al ahorrar batería).
 * `--titulo` es el tamaño del texto. En escritorio la escena vive en un marco de proporción fija
 * (1265×1184) centrado, para que se vea igual con cualquier tamaño de ventana.
 */
export function Hero({ children }: { children: React.ReactNode }) {
  const pista = useRef<HTMLElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const modelo = useRef<HTMLDivElement>(null);
  const fotoInicial = useRef<HTMLDivElement>(null);
  const fotoFinal = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const pantalla = useRef<HTMLDivElement>(null);
  const plano = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const penumbra = useRef<HTMLDivElement>(null);
  const sombra = useRef<HTMLDivElement>(null);
  const pie = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = pista.current!, e = escena.current!, t = titulo.current!, m = modelo.current!;
    const f0 = fotoInicial.current!, f1 = fotoFinal.current!, c = lienzo.current!;
    const pa = pantalla.current!, pl = plano.current!, v = video.current!, pe = penumbra.current!;
    const s = sombra.current!, b = pie.current!, mc = marco.current!;
    const sinInercia = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pincel = c.getContext("2d")!;
    let cuadro = 0;
    let dibujado = -1;
    let actual: number | null = null; // avance que se está mostrando
    let antes = 0;
    // Diferencia entre la vista inicial y la final (la que define el CSS).
    let inicio = { x: 0, y: 0, escala: 1, titulo: 0, vertical: false };

    function ponerPantalla(i: number) {
      const matriz = PANTALLAS[i];
      pl.style.visibility = matriz ? "visible" : "hidden";
      if (matriz) pl.style.transform = matriz;
    }

    // Primero los cuadros pares (el giro completo cuanto antes) y luego los intermedios.
    const secuencia = Array.from({ length: CUADROS }, () => new window.Image());
    [0, 1].forEach((resto) =>
      secuencia.forEach((img, i) => {
        if (i % 2 !== resto) return;
        img.decoding = "async";
        img.fetchPriority = "low";
        img.onload = () => alDesplazar();
        img.src = rutaCuadro(i);
      }),
    );
    const cargado = (i: number) => !!secuencia[i]?.complete && secuencia[i].naturalWidth > 0;

    /** Muestra la foto en alta en los extremos y la secuencia durante el giro. */
    function girar(avance: number) {
      const i = Math.round(avance * (CUADROS - 1));
      const enExtremo = i === 0 || i === CUADROS - 1;
      // Si el cuadro exacto aún no llega, sirve el vecino.
      const j = enExtremo ? undefined : [i, i - 1, i + 1].find(cargado);
      if (j !== undefined && dibujado !== j) {
        pincel.clearRect(0, 0, c.width, c.height);
        pincel.drawImage(secuencia[j], 0, 0, c.width, c.height);
        // Decodifica por adelantado los que siguen: evita tirones en teléfonos.
        const paso = j >= dibujado ? 1 : -1;
        for (let k = 1; k <= 4; k++) if (cargado(j + k * paso)) void secuencia[j + k * paso].decode().catch(() => {});
        dibujado = j;
      }
      // Si un cuadro aún no llega, se conserva el último dibujado.
      const usarLienzo = !enExtremo && dibujado >= 0;
      c.style.opacity = usarLienzo ? "1" : "0";
      f0.style.opacity = !usarLienzo && avance < 0.5 ? "1" : "0";
      f1.style.opacity = !usarLienzo && avance >= 0.5 ? "1" : "0";
      ponerPantalla(usarLienzo ? dibujado : avance < 0.5 ? 0 : CUADROS - 1);
    }

    function pintar(ahora?: number) {
      cuadro = 0;
      const recorrido = p.offsetHeight - e.offsetHeight;
      const meta = limitar((parseFloat(getComputedStyle(e).top) - p.getBoundingClientRect().top) / recorrido / TRAMO_ANIMADO);
      // Sin marca de tiempo (primera vez o cambio de tamaño) se salta directo a la meta.
      if (actual === null || ahora === undefined || sinInercia) actual = meta;
      else actual += (meta - actual) * (1 - Math.exp(-limitar((ahora - antes) / 64) * 64 / INERCIA));
      if (Math.abs(meta - actual) < 0.0004) actual = meta;
      else cuadro = requestAnimationFrame(pintar);
      antes = ahora ?? antes;
      const avance = actual;
      const suave = avance * avance * (3 - 2 * avance);
      const resta = 1 - suave;
      m.style.transform = `translate3d(${inicio.x * resta}px, ${inicio.y * resta}px, 0) scale(${inicio.escala ** resta})`;
      t.style.transform = `translate3d(0, ${inicio.titulo * resta}px, 0)`;
      girar(suave);
      const { inicio: oscura, final: tenue } = PENUMBRA_PANTALLA;
      pe.style.opacity = String(tenue + (oscura - tenue) * resta);
      s.style.opacity = String(SOMBRA_FINAL + (1 - SOMBRA_FINAL) * resta);
      // En pantallas verticales el texto taparía el acercamiento: aparece al avanzar.
      const textoVisible = inicio.vertical ? limitar((suave - 0.55) / 0.35) : 1;
      b.style.opacity = String(textoVisible);
      b.style.visibility = textoVisible ? "visible" : "hidden";
    }

    function medir() {
      // En escritorio el texto y los botones escalan con el marco (sin llegar a ser ilegibles).
      if (window.matchMedia("(min-width: 1024px)").matches) {
        const z = Math.min(1.15, Math.max(0.78, mc.offsetHeight / ALTO_DISENO));
        b.style.zoom = String(z);
        b.style.width = `${Math.min(e.offsetWidth, Math.max(mc.offsetWidth, 832 * z)) / z}px`;
      } else {
        b.style.zoom = "";
        b.style.width = "";
      }
      // offset* ignora las transformaciones: siempre da la posición final.
      const altoImg = Math.min(m.offsetHeight, (m.offsetWidth * IMAGEN.alto) / IMAGEN.ancho);
      const anchoImg = (altoImg * IMAGEN.ancho) / IMAGEN.alto;
      const margenX = (m.offsetWidth - anchoImg) / 2;
      const margenY = (m.offsetHeight - altoImg) / 2;
      pa.style.transform = `translate(${margenX}px, ${margenY}px) scale(${anchoImg / IMAGEN.ancho})`;
      m.dataset.listo = "";

      const arriba = m.offsetTop + margenY + IMAGEN.y0 * altoImg;
      const centro = m.offsetLeft + margenX + ((IMAGEN.x0 + IMAGEN.x1) / 2) * anchoImg;
      const alto = (IMAGEN.y1 - IMAGEN.y0) * altoImg;
      const ancho = (IMAGEN.x1 - IMAGEN.x0) * anchoImg;

      const vertical = mc.offsetWidth < mc.offsetHeight * 0.9;
      const tituloArriba = Math.max(t.offsetTop, mc.offsetHeight * (vertical ? 0.24 : 0.09));
      const arribaInicial = tituloArriba + parseFloat(getComputedStyle(t).fontSize) * SOLAPE_INICIAL;
      const anchoInicial = mc.offsetWidth * (vertical ? 1.4 : 0.76);
      const altoInicial = (anchoInicial * alto) / ancho;

      inicio = {
        x: mc.offsetWidth / 2 - centro,
        y: arribaInicial - arriba,
        escala: altoInicial / alto,
        titulo: tituloArriba - t.offsetTop,
        vertical,
      };
      m.style.transformOrigin = `${centro - m.offsetLeft}px ${arriba - m.offsetTop}px`;
      // La base se funde a negro a poca distancia del borde superior del equipo.
      const bajoElBorde = mc.offsetTop + arribaInicial;
      s.style.top = `${bajoElBorde + Math.min((e.offsetHeight - bajoElBorde) * 0.3, altoInicial * 0.12)}px`;
      cancelAnimationFrame(cuadro);
      pintar();
    }

    function alDesplazar() {
      if (cuadro) return;
      antes = performance.now();
      cuadro = requestAnimationFrame(pintar);
    }
    const tamano = new ResizeObserver(medir);
    tamano.observe(e);
    tamano.observe(mc);
    // El video sólo corre mientras el hero está a la vista.
    const vista = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) void v.play().catch(() => {});
      else v.pause();
    });
    vista.observe(e);
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      tamano.disconnect();
      vista.disconnect();
      window.removeEventListener("scroll", alDesplazar);
      cancelAnimationFrame(cuadro);
      secuencia.forEach((img) => (img.onload = null));
    };
  }, []);

  return (
    <section
      ref={pista}
      aria-labelledby="hero-titulo"
      className="relative h-[calc(max(100svh_-_4rem,36rem)_+_180svh)]"
    >
      <div
        ref={escena}
        className="sticky top-16 isolate h-[calc(100svh-4rem)] min-h-[36rem] overflow-hidden [container-type:size]"
      >
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_50%_45%_at_50%_55%,rgb(255_31_67/0.09),transparent_70%)]"
        />
        <div
          ref={marco}
          className="absolute inset-0 [container-type:size] [--titulo:min(25vw,20rem)] md:[--titulo:min(22vw,36svh,22rem)] lg:m-auto lg:h-[min(100cqh,calc(100cqw*1184/1265))] lg:w-[min(100cqw,calc(100cqh*1265/1184))] lg:[--titulo:22cqw]"
        >
          <h1
            ref={titulo}
            id="hero-titulo"
            className="absolute inset-x-0 top-[2cqh] bg-gradient-to-b from-[#ff1f43] from-20% to-white to-70% bg-clip-text pl-[0.08em] text-center text-[length:var(--titulo)] leading-none font-light tracking-[0.08em] text-transparent uppercase select-none"
          >
            Xayac<span className="sr-only">, checador de asistencia</span>
          </h1>

          <div
            ref={modelo}
            className="absolute inset-x-4 top-[calc(2cqh+var(--titulo)*0.68)] bottom-60 opacity-0 transition-opacity duration-500 data-[listo]:opacity-100 lg:bottom-[2cqh]"
          >
            {/* Detrás de las imágenes: se ve por el hueco de la pantalla. */}
            <div
              ref={pantalla}
              aria-hidden
              className="pointer-events-none absolute top-0 left-0 h-[2718px] w-[2200px] origin-top-left"
              // Oculta hasta que se mide; `medir` reemplaza este transform.
              style={{ transform: "scale(0)" }}
            >
              <div ref={plano} className="absolute top-0 left-0 h-[772px] w-[1280px] origin-top-left bg-black">
                <video
                  ref={video}
                  src="/hero/pantalla.mp4"
                  poster="/hero/pantalla.webp"
                  muted
                  loop
                  playsInline
                  preload="auto"
                  className="h-full w-full object-contain"
                />
                <div ref={penumbra} className="absolute inset-0 bg-black opacity-60" />
                {/* Reflejo del cristal */}
                <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.07)_45%,transparent_62%)]" />
              </div>
            </div>
            <div ref={fotoInicial} className="absolute inset-0">
              <Image
                src="/hero/checador-penumbra.webp"
                alt="Checador Xayac visto en diagonal, con cámara, pantalla de reconocimiento facial y lector de tarjeta."
                fill
                sizes="(orientation: portrait) 150vw, 80vw"
                loading="eager"
                fetchPriority="high"
                className="object-contain"
              />
            </div>
            <canvas
              ref={lienzo}
              width={giro.ancho}
              height={giro.alto}
              aria-hidden
              className="absolute inset-0 h-full w-full object-contain opacity-0"
            />
            <div ref={fotoFinal} className="absolute inset-0 opacity-0">
              <Image
                src="/hero/checador-final-tenue.webp"
                alt=""
                fill
                sizes="(orientation: portrait) 150vw, 80vw"
                loading="eager"
                className="object-contain"
              />
            </div>
          </div>
        </div>

        {/* Funde la base del acercamiento a negro; también da contraste al texto. */}
        <div ref={sombra} className="pointer-events-none absolute inset-x-0 top-1/2 bottom-0 bg-gradient-to-t from-[#070707] from-10% via-[#070707]/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/6 bg-gradient-to-t from-[#070707]/80 to-transparent" />

        {/* El margen derecho deja libre el botón flotante del chat. */}
        <div ref={pie} className="absolute inset-x-0 bottom-0 mx-auto flex flex-col items-start gap-4 px-4 pb-12 md:pr-28 md:pb-16 md:pl-10 lg:flex-row lg:items-end lg:justify-between">
          {children}
        </div>
      </div>
    </section>
  );
}
