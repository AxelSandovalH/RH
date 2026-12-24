"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Moon } from "lucide-react";
import { Etiqueta, Tarjeta, Vacio } from "@/components/ui";
import { activos, LUGARES, TOPE_SEMANAL, copiarAnterior, esNocturno, guardarBorrador, minutosTurno, nombreDe, publicarSemana, useTienda, type Estado, type Turno } from "@/lib/prototipo/tienda";
import { DIA, aCampo, deCampo, diaCorto, duracion, fechaDe, hora, lunesDe, momento, numDia, rangoSemana, semanaDe, sumaDias } from "@/lib/prototipo/tiempo";

const BOTON = "min-h-11 cursor-pointer rounded-lg px-4 text-sm disabled:cursor-default disabled:opacity-40";
const VERDE = `${BOTON} bg-emerald-400 font-semibold text-neutral-950 hover:bg-emerald-300`;
const BORDE = `${BOTON} border border-white/15 hover:bg-white/5`;
const VACIA: Turno[] = Array(7).fill(null);
/** Si la salida es más temprano que la entrada, el turno termina al día siguiente. */
const turno = (ini: number, fin: number, lugar: string): Turno => ({ ini, fin: fin < ini ? fin + DIA : fin, lugar });
const total = (dias: Turno[]) => dias.reduce((t, d) => t + minutosTurno(d), 0);
const corto = (min: number) => hora(min).replace(/ ([ap])\.m\./, "$1");

export function Horarios() {
  const e = useTienda();
  const [quien, setQuien] = useState("todos");
  return (
    <>
      <label className="mb-4 flex flex-wrap items-center gap-3 text-sm text-neutral-400">Ver
        <select value={quien} onChange={(ev) => setQuien(ev.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-neutral-100">
          <option value="todos">Todo el equipo, por semana</option>
          {e.empleados.map((x) => <option key={x.id} value={x.id}>Historial de {x.nombre}</option>)}
        </select>
      </label>
      {quien === "todos" ? <Semana e={e} /> : <HistorialPersona e={e} emp={quien} />}
    </>
  );
}

function Semana({ e }: { e: Estado }) {
  const hoy = fechaDe(e.ahora), actual = lunesDe(hoy);
  const [lunes, setLunes] = useState(actual);
  const [editando, setEditando] = useState<string | null>(null);
  const dias = semanaDe(lunes), pasada = lunes < actual;
  const primera = Object.keys(e.horarios.D001).sort()[0];
  const cambios = activos(e).filter((x) => e.horarios[x.id][lunes]?.borrador).length;
  const sinHorario = activos(e).filter((x) => { const s = e.horarios[x.id][lunes]; return !s?.dias && !s?.borrador; }).length;
  const ir = (l: string) => { setLunes(l); setEditando(null); };
  const flecha = "flex size-11 cursor-pointer items-center justify-center rounded-lg border border-white/15 hover:bg-white/5 disabled:cursor-default disabled:opacity-35";
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" aria-label="Semana anterior" disabled={lunes <= primera} onClick={() => ir(sumaDias(lunes, -7))} className={flecha}><ChevronLeft size={20} aria-hidden /></button>
        <p aria-live="polite" className="min-w-44 text-center font-semibold">{rangoSemana(lunes)}</p>
        <button type="button" aria-label="Semana siguiente" onClick={() => ir(sumaDias(lunes, 7))} className={flecha}><ChevronRight size={20} aria-hidden /></button>
        {lunes !== actual && <button type="button" onClick={() => ir(actual)} className="min-h-11 cursor-pointer text-sm text-emerald-400">Esta semana</button>}
        {!pasada && (
          <div className="flex flex-wrap gap-2 md:ml-auto">
            {sinHorario > 0 && <button type="button" onClick={() => copiarAnterior(lunes)} className={BORDE}>Copiar semana anterior</button>}
            <button type="button" disabled={!cambios} onClick={() => publicarSemana(lunes)} className={VERDE}>{cambios ? `Publicar a ${cambios} ${cambios === 1 ? "persona" : "personas"}` : "Todo publicado"}</button>
          </div>
        )}
      </div>
      {pasada && <p className="mb-3 text-sm text-neutral-400">Semana pasada: solo se puede consultar.</p>}

      <Tarjeta className="relative overflow-x-auto !p-0">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-white/10 text-left text-neutral-400">
            <tr>
              <th className="px-4 py-3 font-medium">Persona</th>
              {dias.map((f) => <th key={f} className={`px-2 py-3 font-medium ${f === hoy ? "text-emerald-400" : ""}`}>{diaCorto(f)} {numDia(f)}</th>)}
              <th className="px-2 py-3 text-right font-medium">Horas</th>
              <th className="px-4 py-3"><span className="sr-only">Editar</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {activos(e).map((x) => {
              const s = e.horarios[x.id][lunes], t = s?.borrador ?? s?.dias;
              return (
                <tr key={x.id} className={editando === x.id ? "bg-white/[0.05]" : ""}>
                  <td className="px-4 py-2"><p className="font-medium">{x.nombre}</p>{s?.borrador && <Etiqueta color="ambar">Sin publicar</Etiqueta>}</td>
                  {dias.map((f, i) => <td key={f} className="px-2 py-2 whitespace-nowrap tabular-nums">{!t ? "" : t[i] ? <>{corto(t[i].ini)}<span className="flex items-center gap-1 text-neutral-400">{corto(t[i].fin)}{esNocturno(t[i]) && <Moon size={12} className="text-indigo-300" aria-label="del día siguiente" />}</span></> : <span className="text-neutral-500">Descansa</span>}</td>)}
                  <td className={`px-2 py-2 text-right whitespace-nowrap ${t && total(t) > TOPE_SEMANAL ? "text-amber-300" : ""}`}>{t ? duracion(total(t)) : "Sin horario"}</td>
                  <td className="px-4 py-2 text-right">{!pasada && <button type="button" onClick={() => setEditando(editando === x.id ? null : x.id)} className="min-h-11 cursor-pointer text-emerald-400">{t ? "Editar" : "Crear"}</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Tarjeta>
      {editando && <Editor key={editando + lunes} e={e} emp={editando} lunes={lunes} cerrar={() => setEditando(null)} />}
    </>
  );
}

function Editor({ e, emp, lunes, cerrar }: { e: Estado; emp: string; lunes: string; cerrar: () => void }) {
  const s = e.horarios[emp][lunes], hoy = fechaDe(e.ahora);
  const [dias, setDias] = useState<Turno[]>(s?.borrador ?? s?.dias ?? VACIA);
  const inicio = useRef<HTMLDivElement>(null);
  useEffect(() => {
    inicio.current?.scrollIntoView({ block: "start" });
  }, []);
  const poner = (i: number, t: Turno) => setDias(dias.map((d, k) => (k === i ? t : d)));
  const base = dias.find(Boolean) ?? { ini: 480, fin: 1020, lugar: LUGARES[0] };
  const malo = dias.some((d) => d && (d.fin - d.ini) % DIA === 0), horas = total(dias);
  const campo = "min-h-11 rounded-lg border border-white/15 bg-[#111] px-2 disabled:opacity-40";
  const copiarLunes = () => setDias(dias.map((d, i) => (semanaDe(lunes)[i] < hoy ? d : i < 5 ? { ...base } : d)));
  return (
    <div ref={inicio} className="scroll-mt-20 pt-4">
    <Tarjeta>
      <h2 className="mb-4 text-lg font-semibold">Horario de {nombreDe(emp)}</h2>
      <ul className="flex flex-col gap-3">
        {semanaDe(lunes).map((f, i) => {
          const d = dias[i], cerrado = f < hoy;
          return (
            <li key={f} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <label className="flex min-h-11 w-32 items-center gap-3 font-medium">
                <input type="checkbox" checked={!!d} disabled={cerrado} onChange={() => poner(i, d ? null : { ...base })} className="size-5 accent-emerald-400" />
                {diaCorto(f)} {numDia(f)}
              </label>
              {d ? (
                <>
                  <input type="time" aria-label={`Entrada del ${diaCorto(f)}`} disabled={cerrado} value={aCampo(d.ini)} onChange={(ev) => ev.target.value && poner(i, turno(deCampo(ev.target.value), d.fin % DIA, d.lugar))} className={campo} />
                  <span className="text-neutral-400">a</span>
                  <input type="time" aria-label={`Salida del ${diaCorto(f)}`} disabled={cerrado} value={aCampo(d.fin)} onChange={(ev) => ev.target.value && poner(i, turno(d.ini, deCampo(ev.target.value), d.lugar))} className={campo} />
                  <select aria-label={`Lugar del ${diaCorto(f)}`} disabled={cerrado} value={d.lugar} onChange={(ev) => poner(i, { ...d, lugar: ev.target.value })} className={campo}>{LUGARES.map((l) => <option key={l}>{l}</option>)}</select>
                  {esNocturno(d) && <span className="flex items-center gap-1.5 text-indigo-300"><Moon size={16} aria-hidden /> Nocturno, sale el {diaCorto(sumaDias(f, 1)).toLowerCase()} {numDia(sumaDias(f, 1))}</span>}
                  {d.fin - d.ini > 720 && <span className="text-amber-300">Son {duracion(d.fin - d.ini)}: revisa las horas</span>}
                </>
              ) : <span className="text-neutral-400">Descansa</span>}
              {cerrado && <span className="text-neutral-500">Ya pasó</span>}
            </li>
          );
        })}
      </ul>
      <p className={`mt-4 text-sm ${horas > TOPE_SEMANAL ? "text-amber-300" : "text-neutral-400"}`}>
        {duracion(horas)} de trabajo.{horas > TOPE_SEMANAL && ` Pasa del máximo ordinario de ${duracion(TOPE_SEMANAL)} en 2027: el resto sería tiempo extra.`}
        <span className="block text-neutral-400">En turnos de más de 6 horas se descuenta 1 hora de comida. Si la salida es más temprano que la entrada, el turno se toma como nocturno.</span>
      </p>
      {malo && <p role="alert" className="mt-2 text-sm text-red-400">La entrada y la salida no pueden ser a la misma hora.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={malo} onClick={() => { guardarBorrador(emp, lunes, dias); cerrar(); }} className={VERDE}>Guardar sin publicar</button>
        <button type="button" onClick={copiarLunes} className={BORDE}>Repetir de lunes a viernes</button>
        <button type="button" onClick={cerrar} className={BORDE}>Cancelar</button>
      </div>
    </Tarjeta>
    </div>
  );
}

function HistorialPersona({ e, emp }: { e: Estado; emp: string }) {
  const semanas = Object.entries(e.horarios[emp]).filter(([, s]) => s.dias).sort(([a], [b]) => (a < b ? 1 : -1)), actual = lunesDe(fechaDe(e.ahora));
  if (!semanas.length) return <Vacio>Sin horarios publicados</Vacio>;
  return (
    <ul className="flex flex-col gap-3">
      {semanas.map(([lunes, s]) => (
        <li key={lunes} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">{rangoSemana(lunes)}</h2>
            {lunes === actual && <Etiqueta color="verde">Esta semana</Etiqueta>}
            {lunes > actual && <Etiqueta color="azul">Próxima</Etiqueta>}
            <p className="text-sm text-neutral-400 md:ml-auto">{duracion(total(s.dias!))}{s.actualizado !== undefined && `, publicado el ${momento(s.actualizado)}`}</p>
          </div>
          <ol className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 xl:grid-cols-7">
            {semanaDe(lunes).map((f, i) => { const t = s.dias![i]; return <li key={f}><p className="text-neutral-400">{diaCorto(f)} {numDia(f)}</p><p className="tabular-nums">{t ? `${corto(t.ini)} a ${corto(t.fin)}` : "Descansa"}</p></li>; })}
          </ol>
        </li>
      ))}
    </ul>
  );
}
