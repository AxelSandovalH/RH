import type { Ref } from "react";

// Valores repartidos sin azar: el servidor y el navegador deben pintar lo mismo.
const entre = (i: number, semilla: number) => Math.abs(Math.sin((i + 1) * semilla) * 1000) % 1;
const GOTAS = Array.from({ length: 26 }, (_, i) => {
  const x = (i + 0.2 + entre(i, 12.9898) * 0.6) / 26; // posición a lo ancho, 0 a 1
  return {
    x,
    dx: (x - 0.5) * 70 + (entre(i, 78.233) - 0.5) * 30, // se abren desde el centro
    dy: 14 + entre(i, 39.346) * 46,
    lado: 2.5 + entre(i, 4.1414) * 2.5,
    ms: 520 + entre(i, 93.989) * 300,
  };
});

const CENTRADO = "absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0";

/** Filo sobre el que aterriza "Xayac": una línea tenue que, al tocarse, salpica luz roja. */
export function Salpicadura({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-0 w-[min(88%,72rem)]">
      <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <span
        data-halo
        className={`${CENTRADO} h-28 w-full bg-[radial-gradient(closest-side,rgb(255_31_67/0.5),rgb(255_31_67/0.14)_55%,transparent)]`}
      />
      <span data-onda className={`${CENTRADO} h-7 w-full rounded-[50%] border border-[#ff4a66]/70`} />
      <span data-onda className={`${CENTRADO} h-12 w-full rounded-[50%] border border-[#ff4a66]/40`} />
      <span
        data-filo
        className={`${CENTRADO} h-0.5 w-full bg-[linear-gradient(90deg,transparent,#ff1f43_22%,#fff_50%,#ff1f43_78%,transparent)] shadow-[0_0_14px_1px_rgb(255_31_67/0.7)]`}
      />
      {GOTAS.map(({ x, lado }, i) => (
        <span
          key={i}
          data-gota
          className="absolute top-0 rounded-full bg-[#ff8093] opacity-0 shadow-[0_0_6px_#ff1f43]"
          style={{ left: `${x * 100}%`, width: lado, height: lado }}
        />
      ))}
    </div>
  );
}

/** El golpe: destello sobre el filo, ondas, gotas de luz y un leve rebote de las letras. */
export function salpicar(filo: HTMLElement, letras: HTMLElement) {
  // La curva va en cada tramo: puesta en la animación entera, el destello se apagaría casi al instante.
  const suave = "cubic-bezier(0.16, 1, 0.3, 1)";
  const todos = (nombre: string) => filo.querySelectorAll<HTMLElement>(`[data-${nombre}]`);
  todos("filo").forEach((x) =>
    x.animate(
      [
        { opacity: 0, scale: "0.08 1", easing: suave },
        { opacity: 1, scale: "0.8 1", offset: 0.3, easing: "ease-in-out" },
        { opacity: 0, scale: "1.1 1" },
      ],
      { duration: 850 },
    ),
  );
  todos("halo").forEach((x) =>
    x.animate(
      [
        { opacity: 0, scale: "0.25 0.3", easing: suave },
        { opacity: 1, scale: "0.9 1", offset: 0.3, easing: "ease-in-out" },
        { opacity: 0, scale: "1.15 0.7" },
      ],
      { duration: 950 },
    ),
  );
  todos("onda").forEach((x, i) =>
    x.animate([{ opacity: 0.8, scale: "0.1 0.2" }, { opacity: 0, scale: "1.1 1.5" }], {
      duration: 800,
      delay: i * 90,
      easing: "cubic-bezier(0.25, 0.6, 0.4, 1)",
    }),
  );
  todos("gota").forEach((x, i) => {
    const { dx, dy, ms } = GOTAS[i];
    x.animate(
      [
        { opacity: 1, translate: "0px 0px" },
        { opacity: 0.9, translate: `${dx * 0.65}px ${-dy}px`, offset: 0.45, easing: "ease-in" },
        { opacity: 0, translate: `${dx}px ${-dy * 0.25}px` },
      ],
      { duration: ms, easing: "ease-out" },
    );
  });
  letras.animate(
    [{ scale: "1 1" }, { scale: "1.012 0.95", offset: 0.22 }, { scale: "0.996 1.018", offset: 0.55 }, { scale: "1 1" }],
    { duration: 560, easing: "ease-out" },
  );
}

/** La misma salpicadura alrededor de un botón redondo. Las piezas se crean al vuelo y se quitan solas. */
export function salpicarBoton(boton: HTMLElement, color: string) {
  const { left, top, width, height } = boton.getBoundingClientRect();
  const suave = "cubic-bezier(0.16, 1, 0.3, 1)";
  const centro = document.createElement("div");
  centro.setAttribute("aria-hidden", "true");
  centro.style.cssText = `position:fixed;left:${left + width / 2}px;top:${top + height / 2}px;z-index:2147483647;pointer-events:none`;
  document.body.append(centro);

  function pieza(lado: number, estilo: string, cuadros: Keyframe[], opciones: KeyframeAnimationOptions) {
    const x = document.createElement("span");
    x.style.cssText = `position:absolute;left:${-lado / 2}px;top:${-lado / 2}px;width:${lado}px;height:${lado}px;border-radius:50%;opacity:0;${estilo}`;
    centro.append(x);
    return x.animate(cuadros, opciones).finished;
  }

  const piezas = [
    pieza(
      180,
      `background:radial-gradient(closest-side,${color}b3,${color}33 55%,transparent)`,
      [
        { opacity: 0, scale: "0.25", easing: suave },
        { opacity: 1, scale: "0.9", offset: 0.3, easing: "ease-in-out" },
        { opacity: 0, scale: "1.15" },
      ],
      { duration: 950 },
    ),
    pieza(
      width,
      `background:radial-gradient(closest-side,#fff,${color} 55%,transparent)`,
      [
        { opacity: 0, scale: "0.4", easing: suave },
        { opacity: 0.95, scale: "1.5", offset: 0.25, easing: "ease-in-out" },
        { opacity: 0, scale: "2" },
      ],
      { duration: 650 },
    ),
    ...[2.6, 3.4].map((alcance, i) =>
      pieza(
        width,
        `border:${i ? 1 : 2}px solid ${color}`,
        [{ opacity: 0.9, scale: "0.9" }, { opacity: 0, scale: String(alcance) }],
        { duration: 800, delay: i * 90, easing: "cubic-bezier(0.25, 0.6, 0.4, 1)" },
      ),
    ),
    ...GOTAS.map(({ lado, ms }, i) => {
      const angulo = ((i + entre(i, 27.17) * 0.6) / GOTAS.length) * Math.PI * 2;
      const lejos = width * 0.8 + entre(i, 61.7) * 48;
      const punto = (r: number, caida = 0) => `${Math.cos(angulo) * r}px ${Math.sin(angulo) * r + caida}px`;
      return pieza(
        lado + 1,
        `background:#c4b5fd;box-shadow:0 0 6px 1px ${color}`,
        [
          { opacity: 1, translate: punto(width * 0.45) },
          { opacity: 0.9, translate: punto(lejos * 0.85), offset: 0.5 },
          { opacity: 0, translate: punto(lejos, 12) },
        ],
        { duration: ms, easing: "ease-out" },
      );
    }),
  ];
  void Promise.allSettled(piezas).then(() => centro.remove());
  boton.animate(
    [{ scale: "1" }, { scale: "0.88", offset: 0.22 }, { scale: "1.08", offset: 0.55 }, { scale: "1" }],
    { duration: 520, easing: "ease-out" },
  );
}
