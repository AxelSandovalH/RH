"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Calendar } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

const limitar = (n: number) => Math.min(1, Math.max(0, n));
const suavizar = (n: number) => limitar(n) ** 2 * (3 - 2 * limitar(n));
const RECORRIDO = 170; // svh que dura el escenario fijo (el scrub va de 0 a 1 a lo largo de él)
const SALIDA = 0.55; // fracción del scrub en la que el primer bloque termina de salir por arriba
const LLEGADA = 0.35; // el scrub empieza (y el bloque ya está en su sitio) cuando el borde del verde llega a esta altura de la ventana
const ADELANTO = 0.3; // cuánto más sube el primer bloque que la sección durante la entrada (en ventanas)
const LINEA = 0.6; // la línea termina de llegar al encabezado del bloque siguiente (que aparece justo después)
const RETRAE = 0.3; // desde aquí el extremo inferior de la línea sube hasta el encabezado del bloque siguiente
const VELOCIDAD = 0.75; // fracción de la velocidad del scroll a la que sube la sección verde mientras entra
// Altura (en ventanas) a la que está su posición natural cuando el verde asoma por el borde inferior.
const INICIO = (1 + VELOCIDAD) / (2 * VELOCIDAD); // el trazo de la línea guía empieza aquí, cuando el titular ya casi sale de la pantalla

/**
 * Sección verde a ancho completo que cubre el final del carrusel.
 *
 * 1. Entrada: sube desde el borde inferior hasta la mitad de la ventana a media velocidad (esquinas
 *    redondeadas, contenido apareciendo); desde ahí corre a la velocidad normal del scroll (a 3/4 de ella mientras entra). Se coloca
 *    100svh sobre el final del carrusel, que sigue fijo hasta que el verde lo cubre por completo. Las
 *    letras del titular son un hueco en el verde y dejan ver lo que hay detrás. El primer bloque sube algo
 *    más rápido que la sección y queda en su sitio antes de que el verde toque el borde superior (cuando su borde llega al primer cuarto de la ventana).
 * 2. Escenario fijo (`pista`, 230svh) con un scrub de GSAP ScrollTrigger de 0 a 1 que empieza cuando el borde
 *    del verde llega al 35% de la ventana, antes de tocar arriba (170svh, para no dejar espacio muerto):
 *    - 0 → 0.55: todo el primer bloque (titular, calendario y texto) sube y sale por arriba, y el hueco
 *      de las letras sube con él. Al final se desvanece.
 *    - Desde que la sección entra, el titular dibuja una línea recta bajo él que se alarga con su
 *      subida y, hacia 0.6, queda tocando el encabezado del bloque siguiente.
 *    - 0.6 →: el encabezado y las tarjetas del bloque entran escalonados con translateY.
 * 3. Al terminar el escenario, `pie` sigue en el flujo normal.
 */
export function EntradaVerde({
  id,
  titulo,
  pantalla,
  bloque,
  pie,
}: {
  id: string;
  titulo: string;
  pantalla: ReactNode;
  bloque: ReactNode;
  pie: ReactNode;
}) {
  const ancla = useRef<HTMLDivElement>(null);
  const sonda = useRef<HTMLDivElement>(null);
  const seccion = useRef<HTMLElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const rampa = useRef<HTMLDivElement>(null);
  const banda = useRef<HTMLDivElement>(null);
  const desplaza = useRef<HTMLDivElement>(null);
  const guia = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const s = seccion.current!, co = contenido.current!, ra = rampa.current!, es = escena.current!;
    const ba = banda.current!, gu = guia.current!, pi = pista.current!, de = desplaza.current!;
    // Medidas del escenario (en su propio sistema de coordenadas, sin transformaciones).
    let recorrido = 0; // cuánto sube el primer bloque para salir por completo
    let nacimiento = 0; // dónde empieza la línea guía (parte baja del titular)
    let destino = 0; // dónde termina (parte alta del encabezado del bloque siguiente)
    let avance = 0; // progreso del scrub (0 a 1)
    let falta = 1; // cuánto le queda al primer bloque para estar en su sitio durante la entrada (1 a 0)
    let altoVentana = 0;
    let extra = 0; // lo que el fondo con el hueco sobresale por arriba, para acompañar al bloque en su entrada

    /** Hace de las letras del titular un hueco en el verde (que sube con él) y mide la línea guía. */
    function medir() {
      const previo = ra.style.transform;
      ra.style.transform = "none"; // se mide sin la entrada animada del contenido
      const caja = co.getBoundingClientRect(); // incluye la subida del scrub: todo se mide relativo a ella
      const local = (r: DOMRect) => ({ x: co.offsetLeft + r.left - caja.left, y: co.offsetTop + r.top - caja.top, b: co.offsetTop + r.bottom - caja.top });
      const ultimo = ra.lastElementChild?.getBoundingClientRect();
      recorrido = ultimo ? local(ultimo).b + 24 : 0;
      const titular = s.querySelector("[data-titular]")?.getBoundingClientRect();
      const movil = window.innerWidth < 768; // en móvil el texto ocupa todo el ancho: la línea nace tras él
      nacimiento = movil && ultimo ? local(ultimo).b : titular ? local(titular).b : 0;
      const encabezado = s.querySelector<HTMLElement>("[data-bloque-titulo]");
      destino = encabezado ? encabezado.offsetTop - 12 : 0;

      const lineas = [...s.querySelectorAll<HTMLElement>("[data-linea]")];
      if (lineas.length) {
        const estilo = getComputedStyle(lineas[0]);
        const ancho = es.offsetWidth;
        extra = Math.ceil(sonda.current!.offsetHeight * ADELANTO);
        const alto = Math.ceil(es.offsetHeight + recorrido + extra);
        const dpr = Math.min(1.5, Math.sqrt(3.2e6 / (ancho * alto)), window.devicePixelRatio || 1);
        const lienzo = document.createElement("canvas");
        lienzo.width = Math.ceil(ancho * dpr);
        lienzo.height = Math.ceil(alto * dpr);
        const g = lienzo.getContext("2d")!;
        g.scale(dpr, dpr);
        g.fillRect(0, 0, ancho, alto);
        g.globalCompositeOperation = "destination-out";
        g.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
        g.textBaseline = "alphabetic";
        lineas.forEach((l) => {
          const texto = l.textContent ?? "";
          const rango = document.createRange();
          rango.selectNodeContents(l);
          const r = local(rango.getBoundingClientRect());
          g.fillText(texto, r.x, r.y + extra + g.measureText(texto).fontBoundingBoxAscent);
        });
        const url = `url(${lienzo.toDataURL("image/png")})`;
        Object.assign(ba.style, { height: `${alto}px`, top: `${-extra}px`, maskImage: url, webkitMaskImage: url, maskSize: "100% 100%", webkitMaskSize: "100% 100%" });
        s.dataset.hueco = "";
      }
      ra.style.transform = previo;
    }

    function mover() {
      const alto = sonda.current!.offsetHeight; // 100svh
      // Posición natural de la sección (sin transformar); la mitad de la ventana es donde termina el tramo lento.
      const lejos = limitar((ancla.current!.getBoundingClientRect().top - alto / 2) / (alto * (INICIO - 0.5)));
      s.style.transform = `translate3d(0, ${-lejos * (1 - VELOCIDAD) * (INICIO - 0.5) * alto}px, 0)`;
      s.style.borderTopLeftRadius = s.style.borderTopRightRadius = `${lejos * 56}px`;
      // El primer bloque (y el hueco de sus letras) sube algo más rápido que la sección hasta quedar en su sitio
      // cuando el borde del verde llega al primer cuarto de la ventana, antes de tocar arriba.
      falta = limitar((ancla.current!.getBoundingClientRect().top - alto * LLEGADA) / (alto * (INICIO - LLEGADA)));
      const baja = `translate3d(0, ${falta * ADELANTO * alto}px, 0)`;
      ra.style.transform = baja;
      de.style.transform = baja;
      ra.style.opacity = String(1 - 0.85 * lejos);
      altoVentana = alto;
      trazar();
    }

    /**
     * Línea guía: el titular la dibuja desde que la sección entra. Su extremo de arriba va pegado al borde
     * inferior del titular (que sube) y el de abajo queda donde estaba el titular al asomar la sección, de modo
     * que se alarga con cada paso; después ese extremo sube hasta el encabezado del bloque siguiente.
     */
    function trazar() {
      const ventaja = ADELANTO * altoVentana;
      const arriba = nacimiento + falta * ventaja - recorrido * limitar(avance / SALIDA);
      const retraida = suavizar((avance - RETRAE) / (LINEA - RETRAE));
      const fin = nacimiento + ventaja + (destino - nacimiento - ventaja) * retraida;
      const largo = fin - arriba;
      gu.style.visibility = largo > 0 ? "visible" : "hidden";
      gu.style.top = `${arriba}px`;
      gu.style.height = `${Math.max(0, largo)}px`;
    }

    medir();
    void document.fonts.ready.then(() => {
      medir();
      mover();
      ScrollTrigger.refresh();
    });

    const q = gsap.utils.selector(s);
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: () => {
        avance = tl.progress();
        trazar();
      },
      scrollTrigger: {
        trigger: ancla.current!,
        // Empieza antes de que el verde toque arriba: el primer bloque ya sube (y la línea nace) mientras entra.
        start: () => `top ${LLEGADA * 100}%`,
        end: () => `+=${pi.offsetHeight - es.offsetHeight + window.innerHeight * LLEGADA - 64}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
    tl.to({}, { duration: 1 }, 0); // la línea de tiempo dura exactamente 1
    tl.to([co, ba], { y: () => -recorrido, duration: SALIDA }, 0);
    tl.to(co, { opacity: 0, ease: "power1.in", duration: 0.22 }, SALIDA - 0.22);
    tl.fromTo(q("[data-bloque-titulo]"), { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, ease: "power2.out", duration: 0.12 }, LINEA);
    tl.fromTo(q("[data-tarjeta]"), { y: 70, opacity: 0 }, { y: 0, opacity: 1, ease: "power3.out", duration: 0.13, stagger: 0.065 }, LINEA + 0.06);

    // El diseño de arriba (hero, carrusel) termina de medirse después de montar: se vuelve a calcular el inicio.
    const recalcular = () => ScrollTrigger.refresh();
    window.addEventListener("load", recalcular);
    const tardio = window.setTimeout(recalcular, 1500);

    let espera = 0;
    const alCambiarTamano = () => {
      clearTimeout(espera);
      espera = window.setTimeout(() => {
        medir();
        mover();
        ScrollTrigger.refresh();
      }, 150);
    };
    const cuadro = requestAnimationFrame(mover);
    window.addEventListener("scroll", mover, { passive: true });
    window.addEventListener("resize", alCambiarTamano);
    return () => {
      cancelAnimationFrame(cuadro);
      clearTimeout(espera);
      clearTimeout(tardio);
      window.removeEventListener("load", recalcular);
      window.removeEventListener("scroll", mover);
      window.removeEventListener("resize", alCambiarTamano);
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  return (
    <div ref={ancla} className="relative z-10 -mt-[100svh]">
      <div ref={sonda} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 h-svh w-0" />
      <section
        ref={seccion}
        id={id}
        aria-labelledby={`${id}-titulo`}
        className="group/ley relative scroll-mt-16 overflow-clip text-[#04130c] will-change-transform"
        style={{ transform: "translate3d(0, -17svh, 0)" }}
      >
        <h2 id={`${id}-titulo`} className="sr-only">{titulo}</h2>
        <div ref={pista} className="relative" style={{ height: `${RECORRIDO}svh` }}>
          <div ref={escena} className="sticky top-16 h-[calc(100svh-4rem)] overflow-clip">
            {/* Fondo verde con el hueco de las letras: acompaña al primer bloque y siempre cubre el escenario. */}
            <div ref={desplaza} aria-hidden className="absolute inset-0 will-change-transform">
              <div ref={banda} className="absolute inset-x-0 top-0 h-full bg-emerald-400" />
            </div>
            <div ref={contenido} className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-4 will-change-transform">
              <div ref={rampa} style={{ opacity: 0.15 }}>{pantalla}</div>
            </div>
            {/* Línea guía: recta, central, nace del titular y desemboca en el encabezado del bloque siguiente. */}
            <div ref={guia} aria-hidden className="pointer-events-none invisible absolute left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-current" />
            <div className="absolute inset-0 mx-auto flex max-w-6xl flex-col items-center justify-center px-4 md:pt-[16svh]">{bloque}</div>
          </div>
        </div>
        <div className="relative bg-emerald-400">{pie}</div>
      </section>
    </div>
  );
}

/** Calendario grande y minimalista con la fecha en que aplican las reglas de la STPS. */
export function CalendarioVigencia() {
  return (
    <div data-icono className="relative mx-auto aspect-square w-[min(44vw,19rem)] md:mr-0 md:ml-auto md:w-[min(26vw,19rem)]" role="img" aria-label="1 de enero de 2027">
      <Calendar className="size-full" strokeWidth={0.7} aria-hidden />
      <div className="absolute inset-0 flex flex-col items-center text-center leading-none">
        <p className="mt-[23%] text-[clamp(0.55rem,1.6vw,1.1rem)] font-semibold tracking-[0.3em] uppercase">Enero 2027</p>
        <p className="mt-[9%] text-[clamp(3.5rem,13vw,10.5rem)] font-semibold tracking-tighter tabular-nums">01</p>
      </div>
    </div>
  );
}
