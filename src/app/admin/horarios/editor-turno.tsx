"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { activos, areaDe, empleadoDe, tramosDe, type Estado, type Tramo } from "@/lib/prototipo/tienda";
import { corto, crearTurno, encima, equipoDe, huecos, semanaEnCurso, type Quien } from "@/lib/prototipo/horarios";
import { DIA, deCampo, diaCorto, fechaDe, hora, numDia, plano, semanaDe } from "@/lib/prototipo/tiempo";
import { BOTON, CAMPO, VERDE } from "./estilos";

export type Cambio = { emps: string[]; dias: number[]; bloques: Tramo[]; fijo: boolean };
const rango = (t: { ini: number; fin: number }) => `${hora(t.ini)} a ${hora(t.fin)}`;
const OPCION = "flex min-h-12 w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-1.5 text-left text-sm";
const marcada = (si: boolean) => (si ? "border-emerald-400 bg-emerald-400/10 font-semibold" : "border-white/15 hover:bg-white/5");

/**
 * Una sola ventana para todo: qué días, qué turno, qué función y a quién más.
 * Se abre desde el día de una persona o desde su nombre.
 */
export function EditorTurno({ e, area, lunes, emp, dia, quien, celular, cerrar, guardar }: { e: Estado; area: string | null; lunes: string; emp: string; dia: number | null; quien: Quien; celular?: boolean; cerrar: () => void; guardar: (c: Cambio) => void }) {
  const x = empleadoDe(e, emp), fechas = semanaDe(lunes), hoy = fechaDe(e.ahora), libres = [0, 1, 2, 3, 4, 5, 6].filter((i) => fechas[i] >= hoy), semana = semanaEnCurso(e, emp, lunes);
  const delDia = (propio: boolean) => (dia === null ? [] : tramosDe(semana[dia]).filter((t) => ((t.area ?? x.area) === x.area) === propio));
  const entreSemana = libres.filter((i) => i < 5);
  const [dias, setDias] = useState<number[]>(dia !== null ? [dia] : entreSemana.length ? entreSemana : libres);
  const [bloques, setBloques] = useState<Tramo[] | null>(() => { const p = delDia(true); return p.length ? p.map(({ ini, fin, funcion }) => ({ ini, fin, funcion })) : null; }); // null: aún no elige; []: descansa
  const [otros, setOtros] = useState<string[]>([]), [buscar, setBuscar] = useState(""), [fijo, setFijo] = useState(false), [segundo, setSegundo] = useState(false), [creando, setCreando] = useState<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { caja.current?.focus({ preventScroll: true }); }, []);

  const cuantos = Math.max(1, bloques?.length ?? 0) + (segundo && bloques?.length === 1 ? 1 : 0);
  const poner = (i: number, t: { ini: number; fin: number }) => { const b = [...(bloques ?? [])]; b[i] = { ini: t.ini, fin: t.fin, funcion: b[i]?.funcion }; setBloques(b); setCreando(null); if (i) setSegundo(false); };
  const alternar = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((y) => y !== v) : [...lista, v]);
  const puestos = [...new Set([...equipoDe(e, x.area), ...activos(e)].map((y) => y.puesto))].filter((p) => p !== x.puesto && !/^Encargad|^Supervisora/.test(p));
  const conFuncion = bloques?.find((b) => b.funcion?.trim())?.funcion?.trim(), apoya = delDia(false), equipo = equipoDe(e, area).filter((y) => y.id !== emp);
  // Dónde hace falta gente en su área, para decidir qué turno darle.
  const faltan = huecos(e, x.area, lunes);
  const faltaEn = (t: { ini: number; fin: number }) => dias.filter((i) => faltan.some((h) => h.i === i && h.t.ini === t.ini && h.t.fin === t.fin)).sort().map((i) => diaCorto(fechas[i]).toLowerCase());
  const listo = dias.length > 0 && bloques !== null && bloques.every((b) => b.funcion === undefined || b.funcion.trim());

  return (
    <div className={`fixed inset-0 z-50 flex justify-center bg-black/70 ${celular ? "items-end" : "items-end sm:items-center sm:p-6"}`} onClick={(ev) => { if (ev.target === ev.currentTarget) cerrar(); }}>
      <div ref={caja} role="dialog" aria-modal="true" aria-label={`Turno de ${x.nombre}`} tabIndex={-1} onKeyDown={(ev) => { if (ev.key === "Escape") cerrar(); }}
        className={`flex max-h-[92%] w-full max-w-xl flex-col overflow-hidden border-white/15 bg-[#121212] !outline-none ${celular ? "rounded-t-3xl border-t" : "rounded-t-3xl border-t sm:rounded-3xl sm:border"}`}>
        <div className="flex items-start justify-between gap-3 border-b border-white/10 py-3 pr-3 pl-5">
          <div><h2 className="text-xl font-semibold">{x.nombre}</h2><p className="text-sm text-neutral-400">{x.puesto}</p></div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="flex size-11 cursor-pointer items-center justify-center text-neutral-400"><X size={22} aria-hidden /></button>
        </div>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
          <section>
            <h3 className="mb-2 font-semibold">¿Qué días?</h3>
            <div className="grid grid-cols-7 gap-1.5">
              {fechas.map((f, i) => <button key={f} type="button" disabled={f < hoy} aria-pressed={dias.includes(i)} onClick={() => setDias(alternar(dias, i))} className={`min-h-14 cursor-pointer rounded-xl border text-center text-xs disabled:cursor-default disabled:opacity-30 ${dias.includes(i) ? "border-emerald-400 bg-emerald-400/10 text-emerald-300" : "border-white/15 text-neutral-400 hover:bg-white/5"}`}>{diaCorto(f)}<span className="block text-base font-semibold text-neutral-100">{numDia(f)}</span></button>)}
            </div>
            {apoya.length > 0 && <p className="mt-2 text-sm text-neutral-400">El {diaCorto(fechas[dia!]).toLowerCase()} también apoya en {areaDe(e, apoya[0].area)}, de {rango(apoya[0])}</p>}
          </section>

          {Array.from({ length: cuantos }, (_, i) => {
            const b = bloques?.[i], resto = (bloques ?? []).filter((_, k) => k !== i), lista = [...e.turnos.map(({ ini, fin }) => ({ ini, fin }))];
            if (b && !lista.some((t) => t.ini === b.ini && t.fin === b.fin)) lista.push({ ini: b.ini, fin: b.fin });
            return (
              <section key={i}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{i ? "Segundo turno" : "¿Qué turno?"}</h3>
                  {i > 0 && <button type="button" onClick={() => { setSegundo(false); setBloques((bloques ?? []).slice(0, i)); }} className="min-h-11 cursor-pointer text-sm text-neutral-400">Quitar</button>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {lista.filter((t) => !resto.some((r) => encima(r, t))).map((t) => {
                    const si = b?.ini === t.ini && b.fin === t.fin;
                    return <button key={`${t.ini}-${t.fin}`} type="button" aria-pressed={si} onClick={() => poner(i, t)} className={`${OPCION} ${marcada(si)}`}><span className="flex-1">{rango(t)}{faltaEn(t).length > 0 && <span className="block text-xs font-normal text-neutral-400">Falta gente: {faltaEn(t).join(", ")}</span>}</span>{si && <Check size={16} aria-hidden className="shrink-0 text-emerald-400" />}</button>;
                  })}
                  {i === 0 && <button type="button" aria-pressed={bloques?.length === 0} onClick={() => { setBloques([]); setSegundo(false); setCreando(null); }} className={`${OPCION} ${marcada(bloques?.length === 0)}`}><span className="flex-1">Descansa</span>{bloques?.length === 0 && <Check size={16} aria-hidden className="shrink-0 text-emerald-400" />}</button>}
                  <button type="button" onClick={() => setCreando(creando === i ? null : i)} className={`${OPCION} border-dashed border-white/25 text-neutral-300 hover:bg-white/5`}><Plus size={16} aria-hidden /> Otro horario</button>
                </div>
                {creando === i && <OtroHorario choca={(t) => resto.some((r) => encima(r, t))} alCrear={(t) => { crearTurno(t.ini, t.fin); poner(i, t); }} />}
                {b && <Funcion puesto={x.puesto} puestos={puestos} valor={b.funcion} cambiar={(funcion) => { setBloques(bloques!.map((y, k) => (k === i ? { ...y, funcion } : y))); if (!funcion) setFijo(false); }} />}
              </section>
            );
          })}
          {bloques?.length === 1 && !segundo && <button type="button" onClick={() => setSegundo(true)} className="-mt-3 flex min-h-11 cursor-pointer items-center gap-2 self-start text-sm text-emerald-400"><Plus size={16} aria-hidden /> Agregar segundo turno (doble)</button>}
          {conFuncion && quien === "rh" && !otros.length && bloques?.length === 1 && <label className="-mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={fijo} onChange={() => setFijo(!fijo)} className="size-5 shrink-0 accent-emerald-400" /> <span>Cambiar su puesto a {conFuncion} de ahora en adelante</span></label>}

          {equipo.length > 0 && (
            <details className="border-t border-white/10 pt-3">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium"><Plus size={16} aria-hidden className="text-emerald-400" /> Poner lo mismo a más personas{otros.length > 0 && ` (${otros.length})`}</summary>
              {equipo.length > 15 && <input type="search" aria-label="Buscar a quién más" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar nombre o puesto" className={`${CAMPO} mt-2 w-full`} />}
              <div className="mt-2 flex flex-wrap gap-2">{equipo.filter((y) => otros.includes(y.id) || plano(`${y.nombre} ${y.puesto}`).includes(plano(buscar.trim()))).sort((a, b) => Number(otros.includes(b.id)) - Number(otros.includes(a.id))).slice(0, Math.max(15, otros.length + 8)).map((y) => <button key={y.id} type="button" aria-pressed={otros.includes(y.id)} onClick={() => { setOtros(alternar(otros, y.id)); setFijo(false); }} className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm ${marcada(otros.includes(y.id))}`}>{y.nombre}</button>)}</div>
            </details>
          )}
        </div>
        <div className="border-t border-white/10 p-4">
          <button type="button" disabled={!listo} onClick={() => guardar({ emps: [emp, ...otros], dias, bloques: bloques!, fijo })} className={`${VERDE} min-h-12 w-full text-base`}>
            {!dias.length ? "Elige al menos un día" : bloques === null ? "Elige un turno" : `Guardar${dias.length > 1 ? ` en ${dias.length} días` : ""}${otros.length ? ` a ${otros.length + 1} personas` : ""}`}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Qué hace en ese turno. Normalmente su puesto; se puede cambiar solo por esos días. */
function Funcion({ puesto, puestos, valor, cambiar }: { puesto: string; puestos: string[]; valor?: string; cambiar: (v?: string) => void }) {
  const [otra, setOtra] = useState(valor !== undefined && !puestos.includes(valor));
  return (
    <div className="mt-3 flex flex-col gap-2">
      <label className="flex flex-col gap-1.5 text-sm text-neutral-300">¿Qué va a hacer?
        <select value={otra ? "*" : valor ?? ""} onChange={(ev) => { const v = ev.target.value; setOtra(v === "*"); cambiar(v === "*" ? "" : v || undefined); }} className={CAMPO}>
          <option value="">{puesto} (lo de siempre)</option>{puestos.map((p) => <option key={p} value={p}>{p}</option>)}<option value="*">Otra función…</option>
        </select>
      </label>
      {otra && <input aria-label="Escribe la función" maxLength={30} value={valor ?? ""} onChange={(ev) => cambiar(ev.target.value)} placeholder="Ej. Recibir proveedores" className={CAMPO} />}
    </div>
  );
}

export function OtroHorario({ choca, alCrear }: { choca: (t: { ini: number; fin: number }) => boolean; alCrear: (t: { ini: number; fin: number }) => void }) {
  const [ini, setIni] = useState(""), [fin, setFin] = useState("");
  const a = ini ? deCampo(ini) : 0, b = fin ? deCampo(fin) : 0, t = { ini: a, fin: b < a ? b + DIA : b }, completo = !!ini && !!fin && a !== b, mal = completo && choca(t);
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-white/15 p-3">
      <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-300">Entrada<input type="time" value={ini} onChange={(ev) => setIni(ev.target.value)} className={CAMPO} /></label>
      <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-300">Salida<input type="time" value={fin} onChange={(ev) => setFin(ev.target.value)} className={CAMPO} /></label>
      <button type="button" disabled={!completo || mal} onClick={() => alCrear(t)} className={BOTON}>Usar {completo ? corto(t) : "este"}</button>
      {completo && t.fin > DIA && <p className="w-full text-sm text-neutral-400">Nocturno: termina al día siguiente.</p>}
      {mal && <p className="w-full text-sm text-amber-300">Se encima con el otro turno.</p>}
    </div>
  );
}
