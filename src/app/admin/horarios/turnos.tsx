"use client";

import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { areaDe, type Estado } from "@/lib/prototipo/tienda";
import { candidatos, cobertura, crearTurno, enTurno, type CambioPlazas, type Candidato } from "@/lib/prototipo/horarios";
import { diaCorto, duracion, fechaDe, fechaLarga, hora, numDia, plano, semanaDe } from "@/lib/prototipo/tiempo";
import { OtroHorario } from "./editor-turno";
import { BOTON, CAMPO, TURNO, VERDE } from "./estilos";
import { Ventana } from "./ventana";

export type Plaza = { ini: number; fin: number; dia: number };
const rango = (t: { ini: number; fin: number }) => `${hora(t.ini)} a ${hora(t.fin)}`;
const breve = (n: string) => { const [a, b] = n.split(" "); return b ? `${a} ${b[0]}.` : a; };

/** Los turnos como lugares por llenar: cada casilla dice quién va y cuántos faltan. */
export function VistaTurnos({ e, area, lunes, dia, abrir }: { e: Estado; area: string | null; lunes: string; dia: number | null; abrir: (p: Plaza) => void }) {
  const [todos, setTodos] = useState(false), [creando, setCreando] = useState(false);
  const fechas = semanaDe(lunes), hoy = fechaDe(e.ahora), pasada = fechas[6] < hoy, usados = cobertura(e, area, lunes);
  const filas = e.turnos.filter((t) => todos || !usados.length || usados.some((f) => f.t.id === t.id)).map((t) => ({ t, dias: usados.find((f) => f.t.id === t.id)?.dias ?? Array.from({ length: 7 }, () => ({ hay: 0, pide: 0 })) }));
  const casilla = (t: { ini: number; fin: number }, i: number, d: { hay: number; pide: number }, amplia: boolean) => {
    const gente = enTurno(e, area, lunes, i, t), tope = amplia ? 8 : 4, falta = fechas[i] >= hoy ? Math.max(0, d.pide - d.hay) : 0, cerrado = fechas[i] < hoy;
    return (
      <button key={i} type="button" disabled={cerrado} onClick={() => abrir({ ini: t.ini, fin: t.fin, dia: i })} aria-label={`${rango(t)}, ${diaCorto(fechas[i])} ${numDia(fechas[i])}: ${gente.length ? gente.slice(0, 8).map((x) => x.x.nombre).join(", ") : "nadie"}${falta ? `, faltan ${falta}` : ""}`}
        className={`flex min-w-0 rounded-lg text-left ${amplia ? "min-h-12 w-full flex-wrap items-center gap-1.5 px-3 py-2" : "min-h-16 flex-col gap-1 p-1"} ${fechas[i] === hoy && !amplia ? "bg-emerald-400/10" : "bg-white/[0.03]"} ${cerrado ? "opacity-60" : "cursor-pointer hover:bg-white/10"}`}>
        {gente.slice(0, tope).map(({ x, b }) => <span key={x.id} className={`min-w-0 truncate rounded px-2 ${amplia ? "py-1 text-sm" : "w-full text-[13px] leading-6"} ${area && x.area !== area ? "border border-dashed border-white/40 text-neutral-300" : TURNO}`}>{amplia ? x.nombre : breve(x.nombre)}{b.funcion && <span className="text-neutral-400"> {b.funcion}</span>}</span>)}
        {gente.length > tope && <span className="px-2 text-xs text-neutral-400">y {gente.length - tope} más</span>}
        {falta > 0 && <span className={`rounded border border-dashed border-red-300/60 px-2 text-red-300 ${amplia ? "py-1 text-sm" : "w-full text-[13px] leading-6"}`}>{falta === 1 ? "Falta 1" : `Faltan ${falta}`}</span>}
        {!gente.length && !falta && !cerrado && <Plus size={14} aria-hidden className={amplia ? "text-neutral-400" : "m-auto text-neutral-600"} />}
      </button>
    );
  };
  return (
    <div className="flex flex-col gap-2">
      {dia !== null ? (
        <ul className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
          {filas.map(({ t, dias }) => <li key={t.id} className="border-t border-white/[0.07] p-3 first:border-t-0"><p className="mb-2 flex items-baseline justify-between gap-3 px-1"><span className="font-semibold">{rango(t)}</span><span className="text-sm text-neutral-400">{dias[dia].pide ? `${dias[dia].hay} de ${dias[dia].pide}` : dias[dia].hay || "Nadie"}</span></p>{casilla(t, dia, dias[dia], true)}</li>)}
        </ul>
      ) : (
        <div role="grid" aria-label="Turnos de la semana" className="rounded-2xl border border-white/10 bg-white/[0.02] px-2 pb-2">
          <div role="row" className="sticky top-0 z-[9] grid grid-cols-[7.5rem_repeat(7,minmax(0,1fr))] gap-1 rounded-t-2xl bg-[#0d0d0d] py-1">
            <span />{fechas.map((f) => <span key={f} role="columnheader" className={`flex min-h-11 flex-col justify-center text-center text-xs leading-4 ${f === hoy ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>{diaCorto(f)}<span className="block text-sm text-neutral-200">{numDia(f)}</span></span>)}
          </div>
          {filas.map(({ t, dias }) => (
            <div key={t.id} role="row" className="grid grid-cols-[7.5rem_repeat(7,minmax(0,1fr))] items-stretch gap-1 border-t border-white/[0.07] py-1">
              <p role="rowheader" className="flex flex-col justify-center px-2 text-sm font-semibold">{hora(t.ini)}<span className="font-normal text-neutral-400">a {hora(t.fin)}</span></p>
              {dias.map((d, i) => casilla(t, i, d, false))}
            </div>
          ))}
        </div>
      )}
      {!pasada && (
        <div className="flex flex-wrap items-center gap-2">
          {usados.length > 0 && (todos || filas.length < e.turnos.length) && <button type="button" onClick={() => setTodos(!todos)} className={BOTON}>{todos ? "Ver solo los que uso" : "Agregar otro turno"}</button>}
          {(todos || !usados.length) && <button type="button" aria-expanded={creando} onClick={() => setCreando(!creando)} className={BOTON}>Crear uno con otras horas</button>}
        </div>
      )}
      {creando && <OtroHorario choca={() => false} alCrear={(t) => { crearTurno(t.ini, t.fin); setCreando(false); setTodos(true); }} />}
    </div>
  );
}

/** Quién trabaja ese turno. Primero salen los que están libres y llevan menos horas. */
export function EditorPlaza({ e, area, lunes, plaza, celular, cerrar, guardar }: { e: Estado; area: string | null; lunes: string; plaza: Plaza; celular?: boolean; cerrar: () => void; guardar: (c: CambioPlazas) => void }) {
  const fechas = semanaDe(lunes), hoy = fechaDe(e.ahora), dentro = enTurno(e, area, lunes, plaza.dia, plaza), propios = dentro.filter(({ x }) => !area || x.area === area).map(({ x }) => x.id), prestados = dentro.filter(({ x }) => area && x.area !== area);
  const pedia = e.cobertura[area ?? "*"]?.[`${plaza.ini}-${plaza.fin}`]?.[plaza.dia] ?? 0;
  const [elegidos, setElegidos] = useState<string[]>(propios), [pide, setPide] = useState(pedia), [dias, setDias] = useState<number[]>([plaza.dia]), [buscar, setBuscar] = useState("");
  // El orden se fija al abrir, para que la lista no brinque al ir eligiendo.
  const [orden] = useState(() => candidatos(e, area, lunes, plaza).sort((a, b) => Number(propios.includes(b.x.id)) - Number(propios.includes(a.x.id))));
  const van = elegidos.length + prestados.length, falta = Math.max(0, pide - van), alternar = (id: string) => setElegidos(elegidos.includes(id) ? elegidos.filter((y) => y !== id) : [...elegidos, id]);
  const buenos = orden.filter((c) => c.libre && !c.nota && !elegidos.includes(c.x.id)), q = plano(buscar.trim()), lista = orden.filter((c) => plano(`${c.x.nombre} ${c.x.puesto} ${areaDe(e, c.x.area)}`).includes(q));
  const grupos: [string, Candidato[]][] = [["Ya están en este turno", lista.filter((c) => propios.includes(c.x.id))], ["Libres ese día", lista.filter((c) => c.libre && !propios.includes(c.x.id))], ["Ya trabajan ese día", lista.filter((c) => !c.libre && !propios.includes(c.x.id))]];
  const cambio = pide !== pedia || elegidos.length !== propios.length || elegidos.some((id) => !propios.includes(id)) || dias.length > 1;
  return (
    <Ventana titulo={rango(plaza)} detalle={`${fechaLarga(fechas[plaza.dia])}${area ? `, ${areaDe(e, area)}` : ""}`} etiqueta={`Quién trabaja de ${rango(plaza)}`} celular={celular} cerrar={cerrar}
      pie={<button type="button" disabled={!cambio} onClick={() => guardar({ turno: plaza, dia: plaza.dia, dias, poner: elegidos, quitar: propios.filter((id) => !elegidos.includes(id)), pide })} className={`${VERDE} min-h-12 w-full text-base`}>{cambio ? `Guardar${dias.length > 1 ? ` en ${dias.length} días` : ""}` : "Elige quién va"}</button>}>
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-semibold">¿Cuánta gente necesitas?</h3><p className="text-sm text-neutral-400">{!pide ? `${van} en este turno` : falta ? `Van ${van}, ${falta === 1 ? "falta 1" : `faltan ${falta}`}` : `Van ${van}, está completo`}</p></div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Necesito menos gente" disabled={!pide} onClick={() => setPide(pide - 1)} className={`${BOTON} px-3`}><Minus size={18} aria-hidden /></button>
          <span aria-live="polite" className="w-10 text-center text-xl font-semibold tabular-nums">{pide}</span>
          <button type="button" aria-label="Necesito más gente" onClick={() => setPide(pide + 1)} className={`${BOTON} px-3`}><Plus size={18} aria-hidden /></button>
        </div>
        {falta > 0 && buenos.length > 0 && <button type="button" onClick={() => setElegidos([...elegidos, ...buenos.slice(0, falta).map((c) => c.x.id)])} className={`${BOTON} w-full`}>{Math.min(falta, buenos.length) === 1 ? "Sugerir a quien lleva menos horas" : `Sugerir a los ${Math.min(falta, buenos.length)} que llevan menos horas`}</button>}
      </section>
      <section>
        {orden.length > 12 && <input type="search" aria-label="Buscar a quién poner" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar nombre o puesto" className={`${CAMPO} mb-4 w-full`} />}
        {prestados.length > 0 && <p className="mb-3 text-sm text-neutral-400">También viene de otra área: {prestados.map(({ x }) => `${x.nombre} (${areaDe(e, x.area)})`).join(", ")}</p>}
        <div className="flex flex-col gap-5">
          {grupos.map(([titulo, gente]) => gente.length > 0 && (
            <div key={titulo}>
              <h3 className="mb-1 text-sm text-neutral-400">{titulo} ({gente.length})</h3>
              <ul className="divide-y divide-white/[0.07]">
                {gente.slice(0, 30).map((c) => {
                  const si = elegidos.includes(c.x.id);
                  return (
                    <li key={c.x.id}>
                      <button type="button" role="checkbox" aria-checked={si} aria-label={c.x.nombre} disabled={c.bloqueado} onClick={() => alternar(c.x.id)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 text-left hover:bg-white/5 disabled:cursor-default disabled:opacity-50">
                        <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-md border ${si ? "border-emerald-400 bg-emerald-400 text-neutral-950" : "border-white/30"}`}>{si && <Check size={16} />}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.x.nombre}</span><span className="block truncate text-sm text-neutral-400">{c.x.puesto}{!area && `, ${areaDe(e, c.x.area)}`}</span>{c.nota && <span className="block text-sm text-amber-300">{c.nota}</span>}</span>
                        <span className="shrink-0 text-right text-sm text-neutral-400">{duracion(c.horas)}<span className="block text-xs">esta semana</span></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {gente.length > 30 && <p className="py-2 text-sm text-neutral-400">Y {gente.length - 30} más. Búscalos por nombre o puesto.</p>}
            </div>
          ))}
          {lista.length === 0 && <p className="text-sm text-neutral-400">Nadie coincide con la búsqueda.</p>}
        </div>
      </section>
      <section className="border-t border-white/10 pt-4">
        <h3 className="font-semibold">Repetir en otros días</h3>
        <p className="mb-2 text-sm text-neutral-400">Pone a la misma gente. Quien ya tenga otro turno ese día se queda como está.</p>
        <div className="grid grid-cols-7 gap-1.5">{fechas.map((f, i) => <button key={f} type="button" disabled={f < hoy || i === plaza.dia} aria-pressed={dias.includes(i)} onClick={() => setDias(dias.includes(i) ? dias.filter((y) => y !== i) : [...dias, i])} className={`min-h-12 cursor-pointer rounded-xl border text-center text-xs disabled:cursor-default ${dias.includes(i) ? "border-emerald-400 bg-emerald-400/10 text-emerald-300" : "border-white/15 text-neutral-400 hover:bg-white/5 disabled:opacity-30"}`}>{diaCorto(f)}<span className="block text-sm font-semibold text-neutral-100">{numDia(f)}</span></button>)}</div>
      </section>
    </Ventana>
  );
}
