"use client";

import { activos, avanzar, irAManana, ponerInternet, ponerUbicacion, reiniciar, useTienda, verComo, verIngreso, type Estado } from "@/lib/prototipo/tienda";
import { DIA, diaCorto, fechaCorta, fechaDe, hora } from "@/lib/prototipo/tiempo";

const LUGAR: [Estado["ubicacion"], string][] = [["en_zona", "En zona"], ["fuera", "A 300 m"], ["sin_gps", "Sin GPS"]];

/** Simula el paso del tiempo, la ubicación y el internet. No es parte de la app. */
/** `alUsar` cierra la hoja en el celular cuando el control cambia de pantalla. */
export function Controles({ alUsar }: { alUsar?: () => void }) {
  const e = useTienda(), hoy = fechaDe(e.ahora);
  const boton = "min-h-11 cursor-pointer rounded-lg border border-white/15 px-3 text-sm hover:bg-white/5";
  const activo = "min-h-11 cursor-pointer rounded-lg border border-amber-300 bg-amber-300/15 px-3 text-sm text-amber-200";
  return (
    <section aria-label="Controles de prueba" className="rounded-2xl border border-dashed border-amber-300/50 p-4">
      <h2 className="font-semibold text-amber-300">Controles de prueba</h2>
      <p className="mt-1 text-sm text-neutral-400">Son para simular situaciones. El trabajador no los ve.</p>
      <label className="mt-4 flex flex-col gap-2 text-sm text-neutral-300">Ver la app como
        <select value={e.yo} onChange={(ev) => { verComo(ev.target.value); alUsar?.(); }} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-neutral-100">{activos(e).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select>
      </label>
      <p className="mt-4 text-2xl font-semibold tabular-nums">{hora(e.ahora % DIA)}</p>
      <p className="text-sm text-neutral-400">{diaCorto(hoy)} {fechaCorta(hoy)}, hora simulada</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => avanzar(15)} className={boton}>+15 min</button>
        <button type="button" onClick={() => avanzar(60)} className={boton}>+1 h</button>
        <button type="button" onClick={() => avanzar(120)} className={boton}>+2 h</button>
        <button type="button" onClick={irAManana} className={boton}>Mañana</button>
      </div>
      <p className="mt-4 text-sm text-neutral-300">Ubicación</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {LUGAR.map(([v, t]) => <button key={v} type="button" aria-pressed={e.ubicacion === v} onClick={() => ponerUbicacion(v)} className={e.ubicacion === v ? activo : boton}>{t}</button>)}
      </div>
      <p className="mt-4 text-sm text-neutral-300">Internet</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[true, false].map((v) => <button key={String(v)} type="button" aria-pressed={e.internet === v} onClick={() => ponerInternet(v)} className={e.internet === v ? activo : boton}>{v ? "Con internet" : "Sin internet"}</button>)}
      </div>
      <p className="mt-4 text-sm text-neutral-300">Primer ingreso</p>
      <button type="button" aria-pressed={e.ingreso} onClick={() => { verIngreso(!e.ingreso); alUsar?.(); }} className={`mt-2 ${e.ingreso ? activo : boton}`}>{e.ingreso ? "Cerrar primer ingreso" : "Ver primer ingreso"}</button>
      <button type="button" onClick={reiniciar} className="mt-4 block min-h-11 cursor-pointer text-sm text-neutral-300 underline">Empezar de cero</button>
    </section>
  );
}
