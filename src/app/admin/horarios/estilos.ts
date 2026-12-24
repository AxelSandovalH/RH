export const BOTON = "min-h-11 cursor-pointer rounded-lg border border-white/15 px-4 text-sm hover:bg-white/5 disabled:cursor-default disabled:opacity-40";
export const VERDE = "min-h-11 cursor-pointer rounded-lg bg-emerald-400 px-4 text-sm font-semibold text-neutral-950 hover:bg-emerald-300 disabled:cursor-default disabled:opacity-40";
export const CAMPO = "min-h-11 min-w-0 rounded-lg border border-white/15 bg-[#111] px-3 text-base text-neutral-100";

/** Tres tonos según la hora de entrada; el número dice cuál turno es. */
export const MOMENTOS = [
  { nombre: "Mañana", tono: "bg-[#4a4336] text-[#f3e8cf]" },
  { nombre: "Tarde", tono: "bg-[#2d4251] text-[#d8e9f5]" },
  { nombre: "Noche", tono: "bg-[#3b3553] text-[#e2dcf7]" },
];
export const tonoDe = (t: { ini: number }) => MOMENTOS[t.ini >= 300 && t.ini < 720 ? 0 : t.ini >= 720 && t.ini < 1140 ? 1 : 2].tono;
