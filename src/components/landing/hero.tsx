"use client";

import { Inter } from "next/font/google";
import Image from "next/image";
import { type ReactNode, useEffect, useRef } from "react";
import giro from "./giro.json";
import { Salpicadura, salpicar } from "./salpicadura";

const inter = Inter({ subsets: ["latin"], weight: "800" });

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
const SOMBRA = { inicio: 0.4, final: 0.1 }; // fundido a negro de la base
const TRAMO_ANIMADO = 0.88;      // el resto del recorrido deja ver la vista completa
const INERCIA = 90;              // ms que tarda el equipo en alcanzar al scroll (aprox. dos tercios)
const INERCIA_TEXTO = 220;       // ms: los textos entran y salen suaves aunque se deslice rápido
// Textos laterales: uno cada vez que el equipo queda de canto ("Asistencia" a la izquierda y, media
// vuelta después, "Nómina" a la derecha). `entra` y `sale` van en avance del giro; `ancho` y `corrido`
// dicen cuánto ocupa el equipo mientras se leen y cuánto se corre a la derecha, en fracciones de su
// ancho en la vista de las fotos, para que el texto quede libre a su lado.
const TEXTOS = [
  { entra: [0.18, 0.255], sale: [0.34, 0.44], ancho: 0.575, corrido: 0.04 },
  { entra: [0.645, 0.725], sale: [0.81, 0.905], ancho: 0.48, corrido: 0.03 },
];
// Pausas suaves: alrededor de cada texto hace falta más scroll para avanzar. Entran y salen
// gradualmente (`borde`); `factor` es cuántas veces más scroll pide el centro del tramo.
const PAUSAS = { tramos: [{ de: 0.28, a: 0.46 }, { de: 0.61, a: 0.79 }], borde: 0.07, factor: 3.4 };

const TEXTO_LATERAL = "absolute top-0 left-1/2 leading-[1.2] whitespace-nowrap opacity-0";
// Vidrio líquido sobrio: cuerpo translúcido con un reflejo diagonal; los filos de luz y el brillo tenue
// son sombras del conjunto (un contorno de texto dejaría ver los trazos internos de la letra).
const VIDRIO =
  "block [filter:drop-shadow(0_-1px_0_rgb(255_255_255/0.6))_drop-shadow(0_1px_0_rgb(255_255_255/0.22))_drop-shadow(0_0_0.2em_rgb(255_255_255/0.2))]";
const CUERPO =
  "block bg-[linear-gradient(112deg,transparent_34%,rgb(255_255_255/0.34)_45%,transparent_57%),linear-gradient(180deg,rgb(255_255_255/0.78)_16%,rgb(255_255_255/0.34)_50%,rgb(255_255_255/0.2)_66%,rgb(255_255_255/0.46)_90%)] bg-clip-text px-[0.06em] text-transparent";

// Aclarado de los renders (no de la pantalla, que es el video de atrás). El lienzo lo aplica al
// dibujar: un filtro CSS sobre algo que cambia en cada cuadro parpadea en teléfonos.
const BRILLO = 0.18;
const LUZ = "brightness-[1.18]"; // el mismo, para las fotos fijas

// Escena y marco: el equipo y las capas de "Xayac" comparten la misma geometría.
const ALTO_ESCENA = "h-[calc(100svh-4rem)] min-h-[36rem] [container-type:size]";
const MARCO =
  "absolute inset-0 [container-type:size] [--titulo:min(25vw,20rem)] md:[--titulo:min(22vw,36svh,22rem)] lg:m-auto lg:h-[min(100cqh,calc(100cqw*1184/1265))] lg:w-[min(100cqw,calc(100cqh*1265/1184))] lg:[--titulo:22cqw]";
const TITULO =
  "absolute inset-x-0 bg-clip-text pl-[0.08em] text-center text-[length:var(--titulo)] leading-none font-light tracking-[0.08em] text-transparent uppercase select-none";
// Silueta del equipo de frente (la pantalla queda fuera): recorta el resplandor y la luz tenue.
const SILUETA = `url(${rutaCuadro(CUADROS - 1)})`;
const BASE_FRENTE = 0.87; // dónde termina el equipo de frente, en fracción del alto de la imagen
// Mayúsculas dentro de la caja de "Xayac", en fracciones del tamaño de letra: dónde apoyan y cuánto miden.
const LETRA = { apoyo: 0.86, alto: 0.72 };
const FUERZA_RESPLANDOR = 0.7;
// Luz que las letras de atrás dejan pasar: sólo sombras muy difusas (radios en alturas de letra), sin
// cuerpo ni trazo. Se dibuja una vez, a baja resolución: al hacer scroll sólo se desplaza.
const DIFUSION = [0.34, 0.36, 0.4, 0.55, 0.8];
const RESOLUCION = 0.25;

const limitar = (n: number) => Math.min(1, Math.max(0, n));
const suavizar = (n: number) => limitar(n) ** 2 * (3 - 2 * limitar(n));

// Scroll acumulado que corresponde a cada avance (400 muestras); sin pausas, el total sería 1.
const PESOS = (() => {
  const { tramos, borde, factor } = PAUSAS;
  const suma = [0];
  for (let i = 1; i <= 400; i++) {
    const x = (i - 0.5) / 400;
    const pausa = tramos.reduce((n, { de, a }) => n + suavizar((x - de + borde) / borde) * (1 - suavizar((x - a) / borde)), 0);
    suma.push(suma[i - 1] + (1 + (factor - 1) * pausa) / 400);
  }
  return suma;
})();
// Alto extra de la sección: 180svh de giro más lo que añaden las pausas, para no acelerar el resto.
const RECORRIDO = Math.round(180 * PESOS[400]);

/** Avance del giro (0 a 1) para una fracción del scroll animado. */
function avanceEn(scroll: number) {
  const meta = scroll * PESOS[400];
  const i = PESOS.findIndex((n) => n >= meta);
  if (i <= 0) return i === 0 ? 0 : 1;
  return (i - 1 + (meta - PESOS[i - 1]) / (PESOS[i] - PESOS[i - 1])) / 400;
}

/**
 * Hero con "Xayac" en grande y el checador por encima. Inicia en penumbra, con un acercamiento a la
 * parte superior del equipo; al hacer scroll la escena queda fija mientras el equipo sube, gira, se
 * ilumina y termina completo y de frente. Cada vez que queda de canto sale un texto desde el centro,
 * por detrás del equipo: "Asistencia" a la izquierda y después "Nómina" a la derecha (en pantallas
 * verticales, el primero arriba de "Xayac" y el segundo bajo el equipo), con una pausa suave del giro.
 * Después de la vista de frente, "Xayac" se queda pegado bajo el encabezado hasta posarse en el filo
 * de la sección siguiente, donde salpica. Mientras el equipo le pasa por delante, su frente recibe un
 * resplandor rojo difuso desde las letras.
 * El equipo sigue al scroll con inercia, salvo con "reducir movimiento", que lo mueve directo (muchos
 * teléfonos lo activan solos al ahorrar batería). `--titulo` es el tamaño del texto. En escritorio la
 * escena vive en un marco de proporción fija (1265×1184) centrado, para que se vea igual con
 * cualquier tamaño de ventana.
 */
export function Hero({ children }: { children: ReactNode }) {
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
  const lados = useRef<HTMLParagraphElement>(null);
  const rotulo = useRef<HTMLDivElement>(null);
  const resplandor = useRef<HTMLDivElement>(null);
  const letrasLuz = useRef<HTMLCanvasElement>(null);
  const filo = useRef<HTMLDivElement>(null);
  const aterrizaje = useRef<HTMLDivElement>(null);
  const luz = useRef<HTMLDivElement>(null);
  const velo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = pista.current!, e = escena.current!, t = titulo.current!, m = modelo.current!;
    const f0 = fotoInicial.current!, f1 = fotoFinal.current!, c = lienzo.current!;
    const pa = pantalla.current!, pl = plano.current!, v = video.current!, pe = penumbra.current!;
    const s = sombra.current!, la = lados.current!, mc = marco.current!;
    const ro = rotulo.current!, br = resplandor.current!, cl = letrasLuz.current!, lu = luz.current!;
    const ve = velo.current!, fi = filo.current!;
    const sinInercia = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // En táctiles no se vuelve a las fotos ni se desenfoca el texto: ambas cosas parpadean.
    const tactil = window.matchMedia("(pointer: coarse)").matches;
    const pincel = c.getContext("2d")!;
    let cuadro = 0;
    let dibujado = -1;
    let fundido = SOMBRA.inicio; // opacidad del fundido de la base
    let contacto = Infinity; // scroll, tras soltarse la escena, en el que "Xayac" toca el filo
    // Geometría en coordenadas de scroll: se mide una vez para no recalcular el diseño en cada cuadro.
    let comienzo = 0; // scroll en el que la escena queda fija
    let recorrido = 1; // cuánto scroll permanece fija
    let tope = 0; // cuánto puede acompañar "Xayac" una vez que la escena se suelta
    let tocando: boolean | null = null;
    let actual: number | null = null; // avance que se está mostrando
    let antes = 0;
    // Diferencia entre la vista inicial y la final (la que define el CSS).
    let inicio = { x: 0, y: 0, escala: 1, titulo: 0 };
    const textos = [...la.children] as HTMLElement[];
    // Posición de cada texto cuando está afuera, y su tamaño.
    let afuera = { x: [0, 0], k: 1, vertical: false };
    let mostrado: number[] | null = null; // cuánto se ve cada texto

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
      const enExtremo = !tactil && (i === 0 || i === CUADROS - 1);
      // Si el cuadro exacto aún no llega, sirve el vecino.
      const j = enExtremo ? undefined : [i, i - 1, i + 1].find(cargado);
      if (j !== undefined && dibujado !== j) {
        // "copy" reemplaza el cuadro de una vez: si el navegador aún no puede dibujar el nuevo,
        // se queda el anterior en lugar de un hueco. La segunda pasada suma el brillo.
        pincel.globalCompositeOperation = "copy";
        pincel.globalAlpha = 1;
        pincel.drawImage(secuencia[j], 0, 0, c.width, c.height);
        pincel.globalCompositeOperation = "lighter";
        pincel.globalAlpha = BRILLO;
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

    /** Cuando el equipo ya sube con la página: resplandor sobre él y salpicadura al llegar al filo. */
    function seguirSubida() {
      const alza = Math.max(0, window.scrollY - comienzo - recorrido);
      // Los fundidos de la base no deben pasar por encima de las letras.
      const despejado = 1 - suavizar(alza / 200);
      ve.style.opacity = String(despejado);
      s.style.opacity = String(fundido * despejado);
      // Salpica al tocar bajando; para repetirlo hay que separarse primero. Al cargar no se dispara.
      if (alza >= contacto) {
        if (tocando === false) salpicar(fi, t);
        tocando = true;
      } else if (tocando === null || alza < contacto - 40) tocando = false;
      const ver = suavizar(alza / 220);
      br.style.visibility = ver ? "visible" : "hidden";
      br.style.opacity = String(ver * FUERZA_RESPLANDOR);
      // La luz baja lo mismo que el equipo sube, así se queda donde están las letras.
      cl.style.transform = `translate3d(0, ${Math.min(alza, tope)}px, 0)`;
    }

    /** Pinta la luz de "Xayac": sólo las sombras de sus letras, de rojo (arriba) a blanco (abajo). */
    function dibujarLuz() {
      const ancho = Math.ceil(mc.offsetWidth * RESOLUCION);
      cl.width = ancho;
      cl.height = Math.ceil(mc.offsetHeight * RESOLUCION);
      const g = cl.getContext("2d")!;
      const tam = parseFloat(getComputedStyle(t).fontSize) * RESOLUCION;
      const arribaLetras = t.offsetTop * RESOLUCION;
      g.font = `300 ${tam}px ${getComputedStyle(t).fontFamily}`;
      const letras = [..."XAYAC"];
      const anchos = letras.map((l) => g.measureText(l).width + tam * 0.08);
      const inicioX = (ancho - anchos.reduce((a, b) => a + b, 0) + tam * 0.08) / 2;
      // Las letras se dibujan fuera del lienzo y sólo su sombra cae dentro.
      const lejos = ancho * 2;
      g.fillStyle = g.shadowColor = "#fff";
      g.shadowOffsetX = lejos;
      for (const radio of DIFUSION) {
        g.shadowBlur = radio * tam;
        let x = inicioX - lejos;
        letras.forEach((l, i) => {
          g.fillText(l, x, arribaLetras + tam * LETRA.apoyo);
          x += anchos[i];
        });
      }
      const degradado = g.createLinearGradient(0, arribaLetras + tam * 0.2, 0, arribaLetras + tam * 0.7);
      degradado.addColorStop(0, "#ff1f43");
      degradado.addColorStop(1, "rgb(255 236 238 / 0.85)");
      g.globalCompositeOperation = "source-in";
      g.shadowColor = "transparent";
      g.fillStyle = degradado;
      g.fillRect(0, 0, cl.width, cl.height);
    }

    function pintar(ahora?: number) {
      cuadro = 0;
      const meta = avanceEn(limitar((window.scrollY - comienzo) / recorrido / TRAMO_ANIMADO));
      // Sin marca de tiempo (primera vez o cambio de tamaño) se salta directo a la meta.
      const directo = actual === null || ahora === undefined || sinInercia;
      const dt = ahora === undefined ? 0 : limitar((ahora - antes) / 64) * 64;
      antes = ahora ?? antes;
      if (directo || actual === null) actual = meta;
      else actual += (meta - actual) * (1 - Math.exp(-dt / INERCIA));
      if (Math.abs(meta - actual) < 0.0004) actual = meta;
      const avance = actual;
      const suave = avance * avance * (3 - 2 * avance);
      const resta = 1 - suave;
      m.style.transform = `translate3d(${inicio.x * resta}px, ${inicio.y * resta}px, 0) scale(${inicio.escala ** resta})`;
      t.style.transform = `translate3d(0, ${inicio.titulo * resta}px, 0)`;
      girar(suave);
      // Luz tenue desde arriba a la derecha, al quedar de frente.
      lu.style.opacity = String(suavizar((suave - 0.975) / 0.025));
      seguirSubida();
      const { inicio: oscura, final: tenue } = PENUMBRA_PANTALLA;
      pe.style.opacity = String(tenue + (oscura - tenue) * resta);
      fundido = SOMBRA.final + (SOMBRA.inicio - SOMBRA.final) * resta;
      let pendiente = actual !== meta;
      const anterior = directo ? null : mostrado;
      mostrado = TEXTOS.map(({ entra, sale }, i) => {
        const objetivo =
          suavizar((suave - entra[0]) / (entra[1] - entra[0])) * (1 - suavizar((suave - sale[0]) / (sale[1] - sale[0])));
        if (!anterior) return objetivo;
        const valor = anterior[i] + (objetivo - anterior[i]) * (1 - Math.exp(-dt / INERCIA_TEXTO));
        if (Math.abs(objetivo - valor) < 0.004) return objetivo;
        pendiente = true;
        return valor;
      });
      textos.forEach((x, i) => {
        const visible = mostrado![i];
        x.style.transform = `translate(calc(-50% + ${afuera.x[i] * visible}px), -50%) scale(${afuera.k * (0.9 + 0.1 * visible)})`;
        x.style.opacity = String(visible);
        x.style.filter = !tactil && visible < 1 ? `blur(${(1 - visible) * 10}px)` : "";
      });
      // En vertical el segundo texto sale abajo: el globo del asistente se aparta mientras tanto.
      document.documentElement.toggleAttribute("data-texto-bajo", afuera.vertical && mostrado[1] > 0.01);
      if (pendiente) cuadro = requestAnimationFrame(pintar);
    }

    function medir() {
      // offset* ignora las transformaciones: siempre da la posición final.
      const altoImg = Math.min(m.offsetHeight, (m.offsetWidth * IMAGEN.alto) / IMAGEN.ancho);
      const anchoImg = (altoImg * IMAGEN.ancho) / IMAGEN.alto;
      const margenX = (m.offsetWidth - anchoImg) / 2;
      const margenY = (m.offsetHeight - altoImg) / 2;
      pa.style.transform = `translate(${margenX}px, ${margenY}px) scale(${anchoImg / IMAGEN.ancho})`;
      m.dataset.listo = "";
      for (const capa of [lu, br]) {
        Object.assign(capa.style, {
          left: `${margenX}px`,
          top: `${margenY}px`,
          width: `${anchoImg}px`,
          height: `${altoImg}px`,
        });
      }
      // El lienzo de la luz coincide con el marco, que es donde están las letras.
      Object.assign(cl.style, {
        left: `${-(m.offsetLeft + margenX)}px`,
        top: `${-(m.offsetTop + margenY)}px`,
        width: `${mc.offsetWidth}px`,
        height: `${mc.offsetHeight}px`,
      });
      dibujarLuz();
      // "Xayac" acompaña al encabezado hasta posarse en el filo de la sección siguiente. Si bajo el
      // equipo no caben las letras, esa sección se separa lo necesario para que lleguen despejadas.
      const tamLetra = parseFloat(getComputedStyle(t).fontSize);
      const pie = mc.offsetTop + t.offsetTop + tamLetra * LETRA.apoyo;
      const baseEquipo = m.offsetTop + mc.offsetTop + margenY + BASE_FRENTE * altoImg;
      const separa = Math.max(0, tamLetra * (LETRA.alto + 0.08) - (e.offsetHeight - baseEquipo));
      contacto = Math.max(0, e.offsetHeight + separa - pie);
      const pegado = parseFloat(getComputedStyle(e).top);
      aterrizaje.current!.style.marginTop = `${separa}px`;
      tope = contacto;
      ro.style.bottom = `${-tope}px`;
      comienzo = p.getBoundingClientRect().top + window.scrollY - pegado;
      recorrido = p.offsetHeight - e.offsetHeight;
      // El scroll suave avanza despacio mientras se leen los textos laterales.
      const raiz = document.documentElement;
      const scrollDe = (suave: number) => {
        const avance = 0.5 - Math.sin(Math.asin(1 - 2 * suave) / 3); // inversa del suavizado
        return Math.round(comienzo + (PESOS[Math.round(avance * 400)] / PESOS[400]) * TRAMO_ANIMADO * recorrido);
      };
      raiz.dataset.lentos = TEXTOS.map(({ entra, sale }) => `${scrollDe((entra[0] + entra[1]) / 2)}:${scrollDe(sale[0])}`).join();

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
      };
      // Textos. En horizontal salen por detrás del equipo hasta el hueco de su lado; en
      // vertical no hay hueco a los lados: el primero va arriba de "Xayac" y el segundo bajo el equipo.
      const anchoE = e.offsetWidth;
      const huecos = TEXTOS.map((txt, i) => {
        const momento = (txt.entra[1] + txt.sale[0]) / 2;
        const escala = inicio.escala ** (1 - momento);
        const centroEquipo = ancho * txt.corrido * escala - inicio.x * momento;
        const mitad = (ancho * txt.ancho * escala) / 2;
        return anchoE / 2 - mitad + (i ? -centroEquipo : centroEquipo);
      });
      const anchos = textos.map((x) => x.offsetWidth);
      const letra = parseFloat(getComputedStyle(la).fontSize);
      // Espacio libre sobre "Xayac" cuando está más arriba mientras se lee el primer texto.
      const libre = mc.offsetTop + t.offsetTop + inicio.titulo * (1 - TEXTOS[0].sale[1]);
      const k = vertical
        ? Math.min(1, (anchoE - 32) / Math.max(...anchos), (libre - 8) / (letra * 1.25))
        : Math.min(1, ...anchos.map((w, i) => (huecos[i] - 32) / w));
      // En horizontal terminan cargados hacia la orilla: más recorrido y lejos del equipo.
      afuera = {
        k,
        vertical,
        x: anchos.map((w, i) => {
          const orilla = vertical ? 16 : Math.max(12, (huecos[i] - w * k) * 0.25);
          return (i ? 1 : -1) * (anchoE / 2 - orilla - (w * k) / 2);
        }),
      };
      // En vertical, el segundo texto queda bajo la base que tiene el equipo en ese momento.
      const despues = TEXTOS[1].sale[0];
      const base =
        mc.offsetTop + arriba + (arribaInicial - arriba) * (1 - despues) + alto * inicio.escala ** (1 - despues);
      textos.forEach((x, i) => {
        const y = !vertical
          ? mc.offsetTop + arriba + alto / 2
          : i ? Math.min(base + letra * k * 1.05, e.offsetHeight - letra * k * 0.75) : libre - letra * k * 0.65;
        x.style.top = `${y}px`;
      });
      la.style.top = "0px";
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
    textos.forEach((x) => tamano.observe(x)); // cambian de ancho al cargar la fuente
    void document.fonts.ready.then(dibujarLuz); // la luz usa la letra de "Xayac"
    // El video sólo corre mientras el hero está a la vista.
    const vista = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) void v.play().catch(() => {});
      else v.pause();
    });
    vista.observe(e);
    window.addEventListener("scroll", alDesplazar, { passive: true });
    // El scroll suave avisa en el mismo cuadro en que mueve la página: el resplandor no se atrasa.
    window.addEventListener("scrollsuave", seguirSubida);
    return () => {
      tamano.disconnect();
      vista.disconnect();
      window.removeEventListener("scroll", alDesplazar);
      window.removeEventListener("scrollsuave", seguirSubida);
      cancelAnimationFrame(cuadro);
      document.documentElement.removeAttribute("data-texto-bajo");
      document.documentElement.removeAttribute("data-lentos");
      secuencia.forEach((img) => (img.onload = null));
    };
  }, []);

  return (
    <>
      <section
        ref={pista}
        aria-labelledby="hero-titulo"
        className="relative"
        style={{ height: `calc(max(100svh - 4rem, 36rem) + ${RECORRIDO}svh)` }}
      >
        {/* "Xayac" va en su propia capa, detrás de la escena: así puede quedarse cuando el equipo sube. */}
        <div ref={rotulo} className="pointer-events-none absolute inset-x-0 top-0 bottom-0">
          <div className={`sticky top-16 ${ALTO_ESCENA}`}>
            <div className={MARCO}>
              <h1
                ref={titulo}
                id="hero-titulo"
                className={`${TITULO} top-[2cqh] origin-[50%_86%] bg-gradient-to-b from-[#ff1f43] from-20% to-white to-70%`}
              >
                Xayac<span className="sr-only">, checador de asistencia</span>
              </h1>
            </div>
          </div>
        </div>

        <div ref={escena} className={`sticky top-16 isolate overflow-hidden ${ALTO_ESCENA}`}>
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_50%_45%_at_50%_55%,rgb(255_31_67/0.09),transparent_70%)]"
          />
          {/* Antes del marco en el documento: salen por detrás del equipo. */}
          <p
            ref={lados}
            className={`${inter.className} pointer-events-none absolute inset-x-0 top-1/2 h-0 text-[length:clamp(3.5rem,9cqw,10rem)] tracking-[-0.045em]`}
          >
            {["Asistencia", "Nómina"].map((texto) => (
              <span key={texto} className={TEXTO_LATERAL}>
                <span className={VIDRIO}>
                  <span className={CUERPO}>{texto}</span>
                </span>
              </span>
            ))}
          </p>

          <div ref={marco} className={MARCO}>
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
              <div ref={fotoInicial} className={`absolute inset-0 z-[1] ${LUZ}`}>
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
                className="absolute inset-0 z-[1] h-full w-full object-contain opacity-0"
              />
              <div ref={fotoFinal} className={`absolute inset-0 z-[1] opacity-0 ${LUZ}`}>
                <Image
                  src="/hero/checador-frente.webp"
                  alt=""
                  fill
                  sizes="(orientation: portrait) 150vw, 80vw"
                  loading="eager"
                  className="object-contain"
                />
              </div>
              <div
                ref={luz}
                aria-hidden
                className="pointer-events-none absolute z-[1] bg-[radial-gradient(ellipse_80%_55%_at_92%_6%,rgb(255_236_232/0.17),rgb(255_236_232/0.06)_45%,transparent_75%)] opacity-0 [mask-repeat:no-repeat] [mask-size:100%_100%]"
                style={{ maskImage: SILUETA }}
              />
              {/* La luz de las letras sobre el frente del equipo, recortada a su silueta. */}
              <div
                ref={resplandor}
                aria-hidden
                className="pointer-events-none invisible absolute z-[1] overflow-hidden will-change-[opacity] [mask-repeat:no-repeat] [mask-size:100%_100%]"
                style={{ maskImage: SILUETA }}
              >
                <canvas ref={letrasLuz} className="absolute max-w-none will-change-transform" />
              </div>
            </div>
          </div>

          {/* Funde la base del acercamiento a negro. */}
          <div ref={sombra} className="will-change-[opacity] pointer-events-none absolute inset-x-0 top-1/2 bottom-0 bg-gradient-to-t from-[#070707] from-10% via-[#070707]/70 to-transparent" />
          <div ref={velo} className="will-change-[opacity] pointer-events-none absolute inset-x-0 bottom-0 h-1/6 bg-gradient-to-t from-[#070707]/35 to-transparent" />
        </div>

      </section>

      {/* La sección siguiente: en su filo aterriza "Xayac". */}
      <div ref={aterrizaje} className="relative">
        <Salpicadura ref={filo} />
        {children}
      </div>
    </>
  );
}
