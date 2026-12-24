"use client";

import { Inter } from "next/font/google";
import Image from "next/image";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { CELULAR, cuadrosCelular } from "./cuadros-celular";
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

// Celulares: los mismos cuadros más chicos y ya aclarados, y el video de la pantalla en 960×540.
const LIENZO_CELULAR = { ancho: 720, alto: 890 }; // mientras gira; quieto usa el tamaño completo
const rutaCelular = (i: number) => `/hero/giro-celular/${String(i).padStart(3, "0")}.webp`;

const SOLAPE_INICIAL = 0.68;     // a qué altura de las letras arranca el equipo
const PENUMBRA_PANTALLA = { inicio: 0.62, final: 0.16 }; // cuánto se oscurece la pantalla
const SOMBRA = { inicio: 0.4, final: 0.1 }; // fundido a negro de la base
const TRAMO_ANIMADO = 0.98;      // casi todo el recorrido anima el giro: sin zona muerta antes de que el equipo suba
const INERCIA = 90;              // ms que tarda el equipo en alcanzar al scroll (aprox. dos tercios)
const INERCIA_CELULAR = 130;     // con el dedo el scroll llega a saltos: un poco más los empareja
const QUIETO = 140;              // ms sin moverse para mostrar el cuadro en alta (celular)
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
const PAUSAS = { tramos: [{ de: 0.28, a: 0.46 }, { de: 0.61, a: 0.79 }], borde: 0.07, factor: 3.4, celular: 2 }; // en celular pausan menos: con el dedo se siente atorado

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
// Mismas letras dentro del recuadro negro: blancas, sin contorno, y la "Y" sigue roja (mismo tamaño y peso).
const TITULO_BLANCO =
  "absolute inset-x-0 top-[2cqh] origin-[50%_86%] pl-[0.08em] text-center text-[length:var(--titulo)] leading-none font-light tracking-[0.08em] text-white uppercase select-none";
const TITULO =
  "absolute inset-x-0 bg-clip-text pl-[0.08em] text-center text-[length:var(--titulo)] leading-none font-light tracking-[0.08em] text-transparent uppercase select-none";
// Silueta del equipo de frente (la pantalla queda fuera): recorta el resplandor y la luz tenue.
const SILUETA = `url(${rutaCuadro(CUADROS - 1)})`;
const BASE_FRENTE = 0.87; // dónde termina el equipo de frente, en fracción del alto de la imagen
// Mayúsculas dentro de la caja de "Xayac", en fracciones del tamaño de letra: dónde apoyan y cuánto miden.
const LETRA = { apoyo: 0.86, alto: 0.72 };
const AIRE = 0.19; // espacio entre el equipo y las letras ya posadas, en tamaños de letra
const ENCOGE = 0.72; // en vertical, a cuánto se reduce el equipo mientras se lee un texto a su lado
const FUERZA_RESPLANDOR = 0.7;
// Luz que las letras de atrás dejan pasar: sólo sombras muy difusas (radios en alturas de letra), sin
// cuerpo ni trazo. Se dibuja una vez, a baja resolución: al hacer scroll sólo se desplaza.
const DIFUSION = [0.34, 0.36, 0.4, 0.55, 0.8];
const RESOLUCION = 0.25;

const limitar = (n: number) => Math.min(1, Math.max(0, n));
const suavizar = (n: number) => limitar(n) ** 2 * (3 - 2 * limitar(n));

// Scroll acumulado que corresponde a cada avance (400 muestras); sin pausas, el total sería 1.
function acumular(factor: number) {
  const { tramos, borde } = PAUSAS;
  const suma = [0];
  for (let i = 1; i <= 400; i++) {
    const x = (i - 0.5) / 400;
    const pausa = tramos.reduce((n, { de, a }) => n + suavizar((x - de + borde) / borde) * (1 - suavizar((x - a) / borde)), 0);
    suma.push(suma[i - 1] + (1 + (factor - 1) * pausa) / 400);
  }
  return suma;
}
const PESOS = acumular(PAUSAS.factor);
const PESOS_CELULAR = acumular(PAUSAS.celular);
// Alto extra de la sección: 180svh de giro más lo que añaden las pausas, para no acelerar el resto.
const RECORRIDO = Math.round(180 * PESOS[400]);
const RECORRIDO_CELULAR = Math.round(180 * PESOS_CELULAR[400]);

/** Avance del giro (0 a 1) para una fracción del scroll animado. */
function avanceEn(scroll: number, pesos: number[]) {
  const meta = scroll * pesos[400];
  const i = pesos.findIndex((n) => n >= meta);
  if (i <= 0) return i === 0 ? 0 : 1;
  return (i - 1 + (meta - pesos[i - 1]) / (pesos[i] - pesos[i - 1])) / 400;
}

/**
 * Hero con "Xayac" en grande y el checador por encima. Inicia en penumbra, con un acercamiento a la
 * parte superior del equipo; al hacer scroll la escena queda fija mientras el equipo sube, gira, se
 * ilumina y termina completo y de frente. Cada vez que queda de canto sale un texto desde el centro,
 * por detrás del equipo: "Asistencia" a la izquierda y después "Nómina" a la derecha, con una pausa
 * suave del giro (en pantallas verticales el equipo se hace a un lado para dejarles sitio).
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
  const capa = useRef<HTMLDivElement>(null);
  const banda = useRef<HTMLDivElement>(null);
  const escenaBanda = useRef<HTMLDivElement>(null);
  const tituloBanda = useRef<HTMLParagraphElement>(null);
  const luz = useRef<HTMLDivElement>(null);
  const velo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = pista.current!, e = escena.current!, t = titulo.current!, m = modelo.current!;
    const f0 = fotoInicial.current!, f1 = fotoFinal.current!, c = lienzo.current!;
    const pa = pantalla.current!, pl = plano.current!, v = video.current!, pe = penumbra.current!;
    const s = sombra.current!, la = lados.current!, mc = marco.current!;
    const ro = rotulo.current!, br = resplandor.current!, cl = letrasLuz.current!, lu = luz.current!;
    const ve = velo.current!, fi = filo.current!;
    const ca = capa.current!, ba = banda.current!, eb = escenaBanda.current!, tb = tituloBanda.current!;
    const sinInercia = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // En táctiles no se vuelve a las fotos ni se desenfoca el texto: ambas cosas parpadean.
    const tactil = window.matchMedia("(pointer: coarse)").matches;
    const celular = window.matchMedia(CELULAR).matches;
    const pesos = celular ? PESOS_CELULAR : PESOS;
    // En celular los cuadros se decodifican fuera del dibujo; si el navegador no puede, va como en escritorio.
    const ligero = celular && "createImageBitmap" in window;
    /** Cambia el tamaño del lienzo (lo borra: hay que dibujar enseguida). */
    const medidas = (ancho: number, alto: number) => {
      if (c.width !== ancho) Object.assign(c, { width: ancho, height: alto });
    };
    if (ligero) {
      // En su propia capa: al moverse no se vuelven a pintar las sombras de los textos.
      m.style.willChange = "transform";
      for (const x of la.children) (x as HTMLElement).style.willChange = "transform, opacity";
    }
    let enVista = false; // el hero está en pantalla
    let deEspaldas = false;
    let alzaPrevia = -1;
    let reposo = 0; // temporizador del cuadro en alta
    let enAlta = -1; // cuadro que ya se ve en alta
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
    let pieCapa = 0; // dónde apoyan las letras, medido desde lo alto de su capa
    let bandaAlto = 0; // alto del recuadro blanco y lo que sobrepasa el filo
    let bandaExtra = 0;
    let actual: number | null = null; // avance que se está mostrando
    let antes = 0;
    // Diferencia entre la vista inicial y la final (la que define el CSS).
    let inicio = { x: 0, y: 0, escala: 1, titulo: 0 };
    const textos = [...la.children] as HTMLElement[];
    // Posición de cada texto cuando está afuera, su tamaño y, en vertical, cuánto se aparta el equipo.
    let afuera = { x: [0, 0], k: 1, aparta: [] as { x: number; y: number }[] };
    let mostrado: number[] | null = null; // cuánto se ve cada texto

    function ponerPantalla(i: number) {
      const matriz = PANTALLAS[i];
      pl.style.visibility = matriz ? "visible" : "hidden";
      if (matriz) pl.style.transform = matriz;
      // De espaldas no se ve la pantalla: en celular el video descansa.
      if (ligero && deEspaldas !== !matriz) {
        deEspaldas = !matriz;
        moverVideo();
      }
    }

    function moverVideo() {
      if (enVista && !deEspaldas) void v.play().catch(() => {});
      else v.pause();
    }

    // Primero los cuadros pares (el giro completo cuanto antes) y luego los intermedios.
    const cuadros = ligero ? cuadrosCelular(CUADROS, rutaCelular, () => alDesplazar()) : null;
    const secuencia = Array.from({ length: ligero ? 0 : CUADROS }, () => new window.Image());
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

    /** Dibuja en alta el cuadro en el que se detuvo el giro, si sigue ahí cuando termina de abrirse. */
    async function afinar(i: number) {
      try {
        const r = await fetch(rutaCuadro(i));
        if (!r.ok) return;
        const mapa = await createImageBitmap(await r.blob());
        if (dibujado === i && enAlta !== i) {
          medidas(giro.ancho, giro.alto);
          pincel.globalCompositeOperation = "copy";
          pincel.drawImage(mapa, 0, 0, c.width, c.height);
          pincel.globalCompositeOperation = "lighter";
          pincel.globalAlpha = BRILLO;
          pincel.drawImage(mapa, 0, 0, c.width, c.height);
          pincel.globalAlpha = 1;
          enAlta = i;
        }
        mapa.close();
      } catch {
        // sin red se queda el cuadro ligero
      }
    }

    /** Muestra la foto en alta en los extremos y la secuencia durante el giro. */
    function girar(avance: number) {
      const i = Math.round(avance * (CUADROS - 1));
      if (cuadros) {
        const cerca = cuadros.pedir(i);
        // Si el más cercano está más lejos que el que ya se ve, se queda el que ya se ve.
        // Al detenerse, el cuadro exacto se cambia por el grande: se ve nítido sin pesar durante el giro.
        if (enAlta !== i) {
          clearTimeout(reposo);
          reposo = window.setTimeout(() => void afinar(i), QUIETO);
        }
        if (cerca && cerca.cuadro !== dibujado && (dibujado < 0 || Math.abs(cerca.cuadro - i) < Math.abs(dibujado - i))) {
          medidas(LIENZO_CELULAR.ancho, LIENZO_CELULAR.alto);
          pincel.globalCompositeOperation = "copy";
          pincel.drawImage(cerca.mapa, 0, 0, c.width, c.height);
          dibujado = cerca.cuadro;
          enAlta = -1;
        }
        const hay = dibujado >= 0;
        c.style.opacity = hay ? "1" : "0";
        f0.style.visibility = f1.style.visibility = hay ? "hidden" : "";
        ponerPantalla(hay ? dibujado : 0);
        return;
      }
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
      // Mientras la escena sigue fija no hay nada que mover.
      if (ligero && alza === 0 && alzaPrevia === 0) {
        s.style.opacity = String(fundido);
        return;
      }
      alzaPrevia = alza;
      // Los fundidos de la base no deben pasar por encima de las letras.
      const despejado = 1 - suavizar(alza / 200);
      ve.style.opacity = String(despejado);
      s.style.opacity = String(fundido * despejado);
      // Salpica al tocar bajando; para repetirlo hay que separarse primero. Al cargar no se dispara.
      if (alza >= contacto) {
        if (tocando === false) salpicar(fi, t, tb);
        tocando = true;
      } else if (tocando === null || alza < contacto - 40) tocando = false;
      // El recuadro se llena de arriba abajo a medida que las letras bajan a posarse en él; las que
      // quedan dentro pasan a ser blancas, con la "Y" roja (copia recortada al recuadro).
      const cr = ca.getBoundingClientRect().top;
      const br0 = ba.getBoundingClientRect().top;
      const lleno = Math.min(bandaAlto, Math.max(0, cr + pieCapa - br0 + bandaExtra));
      ba.style.clipPath = `inset(0 0 ${bandaAlto - lleno}px 0)`;
      eb.style.transform = `translate3d(0, ${cr - br0}px, 0)`;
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
      const meta = avanceEn(limitar((window.scrollY - comienzo) / recorrido / TRAMO_ANIMADO), pesos);
      // Sin marca de tiempo (primera vez o cambio de tamaño) se salta directo a la meta.
      const directo = actual === null || ahora === undefined || sinInercia;
      const dt = ahora === undefined ? 0 : limitar((ahora - antes) / 64) * 64;
      antes = ahora ?? antes;
      if (directo || actual === null) actual = meta;
      else actual += (meta - actual) * (1 - Math.exp(-dt / (ligero ? INERCIA_CELULAR : INERCIA)));
      if (Math.abs(meta - actual) < 0.0004) actual = meta;
      const avance = actual;
      const suave = avance * avance * (3 - 2 * avance);
      const resta = 1 - suave;
      t.style.transform = `translate3d(0, ${inicio.titulo * resta}px, 0)`;
      girar(suave);
      // Luz tenue desde arriba a la derecha, al quedar de frente.
      lu.style.opacity = String(suavizar((suave - 0.975) / 0.025));
      if (ligero) lu.style.visibility = suave > 0.975 ? "visible" : "hidden";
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
      // En vertical el equipo se encoge y se hace a un lado mientras sale cada texto.
      let [dx, dy, encogido] = [0, 0, 1];
      afuera.aparta.forEach((a, i) => {
        dx += a.x * mostrado![i];
        dy += a.y * mostrado![i];
        encogido *= 1 - (1 - ENCOGE) * mostrado![i];
      });
      m.style.transform = `translate3d(${inicio.x * resta + dx}px, ${inicio.y * resta + dy}px, 0) scale(${inicio.escala ** resta * encogido})`;
      textos.forEach((x, i) => {
        const visible = mostrado![i];
        x.style.transform = `translate(calc(-50% + ${afuera.x[i] * visible}px), -50%) scale(${afuera.k * (0.9 + 0.1 * visible)})`;
        x.style.opacity = String(visible);
        x.style.filter = !tactil && visible < 1 ? `blur(${(1 - visible) * 10}px)` : "";
      });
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
      pieCapa = pie;
      const baseEquipo = m.offsetTop + mc.offsetTop + margenY + BASE_FRENTE * altoImg;
      const separa = Math.max(0, tamLetra * (LETRA.alto + AIRE) - (e.offsetHeight - baseEquipo));
      contacto = Math.max(0, e.offsetHeight + separa - pie);
      const pegado = parseFloat(getComputedStyle(e).top);
      aterrizaje.current!.style.marginTop = `${separa}px`;
      // Recuadro negro: abarca las letras en su posición final (ancho del texto, alto de mayúsculas con aire).
      const rango = document.createRange();
      rango.selectNodeContents(t.firstChild!);
      const ancho0 = aterrizaje.current!.offsetWidth;
      const anchoBanda = Math.min(ancho0, rango.getBoundingClientRect().width + tamLetra * 0.5);
      bandaExtra = tamLetra * 0.03;
      bandaAlto = tamLetra * (LETRA.alto + AIRE) + bandaExtra;
      Object.assign(ba.style, {
        left: `${(ancho0 - anchoBanda) / 2}px`,
        width: `${anchoBanda}px`,
        top: `${-(bandaAlto - bandaExtra)}px`,
        height: `${bandaAlto}px`,
      });
      Object.assign(eb.style, { left: `${-(ancho0 - anchoBanda) / 2}px`, width: `${ancho0}px` });
      tope = contacto;
      ro.style.bottom = `${-tope}px`;
      comienzo = p.getBoundingClientRect().top + window.scrollY - pegado;
      recorrido = p.offsetHeight - e.offsetHeight;
      // El scroll suave avanza despacio mientras se leen los textos laterales.
      const raiz = document.documentElement;
      const scrollDe = (suave: number) => {
        const avance = 0.5 - Math.sin(Math.asin(1 - 2 * suave) / 3); // inversa del suavizado
        return Math.round(comienzo + (pesos[Math.round(avance * 400)] / pesos[400]) * TRAMO_ANIMADO * recorrido);
      };
      raiz.dataset.lentos = TEXTOS.map(({ entra, sale }) => `${scrollDe((entra[0] + entra[1]) / 2)}:${scrollDe(sale[0])}`).join();

      const arriba = m.offsetTop + margenY + IMAGEN.y0 * altoImg;
      const centro = m.offsetLeft + margenX + ((IMAGEN.x0 + IMAGEN.x1) / 2) * anchoImg;
      const alto = (IMAGEN.y1 - IMAGEN.y0) * altoImg;
      const ancho = (IMAGEN.x1 - IMAGEN.x0) * anchoImg;

      const vertical = mc.offsetWidth < mc.offsetHeight * 0.9;
      const tituloArriba = Math.max(t.offsetTop, mc.offsetHeight * (vertical ? 0.24 : 0.09));
      const arribaInicial = tituloArriba + parseFloat(getComputedStyle(t).fontSize) * SOLAPE_INICIAL;
      const anchoInicial = mc.offsetWidth * (vertical ? 0.84 : 0.76);
      const altoInicial = (anchoInicial * alto) / ancho;

      inicio = {
        x: mc.offsetWidth / 2 - centro,
        y: arribaInicial - arriba,
        escala: altoInicial / alto,
        titulo: tituloArriba - t.offsetTop,
      };
      // Textos: salen por detrás del equipo hasta el hueco de su lado, a su misma altura. En vertical casi
      // no hay hueco: el equipo se encoge y se va hacia la orilla contraria mientras se lee cada uno.
      const anchoE = e.offsetWidth;
      const sitios = TEXTOS.map((txt, i) => {
        const momento = (txt.entra[1] + txt.sale[0]) / 2;
        const escala = inicio.escala ** (1 - momento);
        const reducida = vertical ? escala * ENCOGE : escala;
        const centroEquipo = ancho * txt.corrido * reducida - inicio.x * momento;
        const mitad = (ancho * txt.ancho * reducida) / 2;
        const lado = i ? -1 : 1;
        const destino = vertical ? lado * (anchoE / 2 - 8 - mitad) : centroEquipo;
        return {
          hueco: anchoE / 2 - mitad + lado * destino,
          aparta: { x: destino - centroEquipo, y: (alto * (escala - reducida)) / 2 },
          y: mc.offsetTop + arriba + (vertical ? (arribaInicial - arriba) * (1 - momento) + (alto * escala) / 2 : alto / 2),
        };
      });
      const anchos = textos.map((x) => x.offsetWidth);
      const k = Math.min(1, ...anchos.map((w, i) => (sitios[i].hueco - (vertical ? 20 : 32)) / w));
      // En horizontal terminan cargados hacia la orilla: más recorrido y lejos del equipo.
      afuera = {
        k,
        aparta: vertical ? sitios.map((s) => s.aparta) : [],
        x: anchos.map((w, i) => {
          const orilla = vertical ? 12 : Math.max(12, (sitios[i].hueco - w * k) * 0.25);
          return (i ? 1 : -1) * (anchoE / 2 - orilla - (w * k) / 2);
        }),
      };
      textos.forEach((x, i) => (x.style.top = `${sitios[i].y}px`));
      la.style.top = "0px";
      m.style.transformOrigin = `${centro - m.offsetLeft}px ${arriba - m.offsetTop}px`;
      // La base se funde a negro a poca distancia del borde superior del equipo.
      const bajoElBorde = mc.offsetTop + arribaInicial;
      s.style.top = `${bajoElBorde + Math.min((e.offsetHeight - bajoElBorde) * 0.3, altoInicial * 0.12)}px`;
      cancelAnimationFrame(cuadro);
      alzaPrevia = -1;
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
      enVista = entrada.isIntersecting;
      moverVideo();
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
      document.documentElement.removeAttribute("data-lentos");
      secuencia.forEach((img) => (img.onload = null));
      cuadros?.cerrar();
      clearTimeout(reposo);
      dibujado = -1;
    };
  }, []);

  return (
    <>
      <section
        ref={pista}
        aria-labelledby="hero-titulo"
        className="relative h-[calc(max(100svh-4rem,36rem)+var(--recorrido))] max-md:pointer-coarse:h-[calc(max(100svh-4rem,36rem)+var(--recorrido-celular))]"
        style={{ "--recorrido": `${RECORRIDO}svh`, "--recorrido-celular": `${RECORRIDO_CELULAR}svh` } as CSSProperties}
      >
        {/* "Xayac" va en su propia capa, detrás de la escena: así puede quedarse cuando el equipo sube. */}
        <div ref={rotulo} className="pointer-events-none absolute inset-x-0 top-0 bottom-0">
          <div ref={capa} className={`sticky top-16 ${ALTO_ESCENA}`}>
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
                    poster="/hero/pantalla.webp"
                    muted
                    loop
                    playsInline
                    preload="auto"
                    className="h-full w-full object-contain"
                  >
                    <source src="/hero/pantalla-celular.mp4" media={CELULAR} type="video/mp4" />
                    <source src="/hero/pantalla.mp4" type="video/mp4" />
                  </video>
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
      <div ref={aterrizaje} className="relative overflow-x-clip">
        <div ref={banda} aria-hidden className="pointer-events-none absolute overflow-hidden bg-[#070707]" style={{ clipPath: "inset(0 0 100% 0)" }}>
          <div ref={escenaBanda} className={`absolute top-0 ${ALTO_ESCENA}`}>
            <div className={MARCO}>
              <p ref={tituloBanda} className={TITULO_BLANCO}>
                Xa<span className="text-[#ff1f43]">y</span>ac
              </p>
            </div>
          </div>
        </div>
        <Salpicadura ref={filo} />
        {children}
      </div>
    </>
  );
}
