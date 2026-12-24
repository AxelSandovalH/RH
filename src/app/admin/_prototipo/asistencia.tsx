"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Etiqueta, Titulo } from "@/components/ui";
import { textoTurno, INICIO_REGISTROS, SITUACION, pedirFicha, situacion, useTienda, type Situacion } from "@/lib/prototipo/tienda";
import { duracion, fechaDe, fechaLarga, hora, plano, sumaDias } from "@/lib/prototipo/tiempo";

const FILTROS: [string, string, Situacion[]][] = [
  ["todos", "Con turno", ["turno", "descanso", "entre", "tarde", "por_llegar", "termino", "falta", "justificada", "sin_salida"]],
  ["presentes", "Trabajando", ["turno", "descanso"]], ["ausentes", "No llegaron", ["tarde", "falta", "justificada"]], ["salida", "Sin salida", ["sin_salida"]],
];

/** Quién vino, a qué hora y cuánto trabajó, para cualquier día. */
export function AsistenciaViva() {
  const e = useTienda(), hoy = fechaDe(e.ahora);
  const [elegida, setElegida] = useState<string | null>(null), [filtro, setFiltro] = useState("todos"), [lugar, setLugar] = useState(""), [buscar, setBuscar] = useState(""), [limite, setLimite] = useState(50);
  const fecha = elegida ?? hoy;
  const todas = e.empleados.filter((x) => x.ingreso <= fecha && (!x.baja || x.baja >= fecha) && (!lugar || x.area === lugar) && plano(`${x.nombre} ${x.id} ${x.puesto}`).includes(plano(buscar.trim()))).map((x) => ({ x, s: situacion(e, x.id, fecha) }));
  const de = (c: Situacion[]) => todas.filter((f) => c.includes(f.s.clave)), filas = de(FILTROS.find(([k]) => k === filtro)![2]);
  const flecha = "flex size-11 cursor-pointer items-center justify-center rounded-lg border border-white/15 hover:bg-white/5 disabled:cursor-default disabled:opacity-35";
  const ficha = (emp: string) => ({ href: "/admin/empleados", onClick: () => pedirFicha(emp) });
  return (
    <div className="max-w-6xl">
      <Titulo descripcion="Lo que registra el equipo, día por día. Prueba con datos inventados.">Asistencia</Titulo>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Día anterior" disabled={fecha <= INICIO_REGISTROS} onClick={() => setElegida(sumaDias(fecha, -1))} className={flecha}><ChevronLeft size={20} aria-hidden /></button>
          <input type="date" aria-label="Día" value={fecha} min={INICIO_REGISTROS} max={hoy} onChange={(ev) => ev.target.value && setElegida(ev.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3" />
          <button type="button" aria-label="Día siguiente" disabled={fecha >= hoy} onClick={() => setElegida(sumaDias(fecha, 1))} className={flecha}><ChevronRight size={20} aria-hidden /></button>
          {fecha !== hoy && <button type="button" onClick={() => setElegida(null)} className="min-h-11 cursor-pointer px-2 text-sm text-emerald-400">Hoy</button>}
        </div>
        <div className="flex flex-1 flex-wrap justify-end gap-2">
        <input type="search" aria-label="Buscar persona" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar persona" className="min-h-11 min-w-44 flex-1 rounded-lg border border-white/15 bg-transparent px-3 text-base sm:max-w-64" />
        <select aria-label="Área" value={lugar} onChange={(ev) => setLugar(ev.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-sm"><option value="">Todas las áreas</option>{e.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select>
        </div>
      </div>
      <h2 aria-live="polite" className="mb-3 text-lg font-semibold">{fechaLarga(fecha)}{fecha === hoy && ", hoy"}</h2>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTROS.map(([k, t, c]) => <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)} className={`min-h-11 cursor-pointer rounded-lg px-4 text-sm font-medium ${filtro === k ? "bg-emerald-400/10 text-emerald-400" : "text-neutral-400 hover:bg-white/5"}`}>{t} ({de(c).length})</button>)}
      </div>
      {filas.length === 0 ? <p className="rounded-2xl border border-white/10 p-6 text-center text-sm text-neutral-400">Nadie en esta lista.</p> : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] xl:block">
            <table className="w-full table-fixed text-sm">
              <colgroup><col className="w-[20%]" /><col className="w-[20%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[12%]" /><col className="w-[10%]" /><col className="w-[14%]" /></colgroup>
              <thead className="border-b border-white/10 text-left text-neutral-400"><tr>{["Persona", "Turno", "Entrada", "Descanso", "Salida", "Horas", "Estado"].map((t) => <th key={t} className="px-4 py-3 font-medium">{t}</th>)}</tr></thead>
              <tbody className="divide-y divide-white/10">
                {filas.slice(0, limite).map(({ x, s }) => (
                  <tr key={x.id} className="h-14">
                    <td className="px-4"><Link {...ficha(x.id)} className="font-medium underline-offset-4 hover:underline">{x.nombre}</Link></td>
                    <td className="px-4 text-neutral-400">{textoTurno(s.turno)}</td>
                    <td className="px-4 tabular-nums">{s.j.entrada && hora(s.j.entrada.min)}{s.retardo > 0 && <span className="block text-xs text-amber-300">{duracion(s.retardo)} tarde</span>}</td>
                    <td className="px-4 text-neutral-400">{s.j.descansos.length > 0 && duracion(s.j.descansos.reduce((t, d) => t + (d.fin ?? d.ini) - d.ini, 0))}</td>
                    <td className="px-4 tabular-nums">{s.j.salida && hora(s.j.salida.min)}</td>
                    <td className="px-4 font-medium">{s.trabajado > 0 && duracion(s.trabajado)}</td>
                    <td className="px-4"><Etiqueta color={SITUACION[s.clave].color}>{SITUACION[s.clave].texto}</Etiqueta>{s.j.marcas.some((m) => m.estado === "por_revisar") && <Link href="/admin/peticiones" className="block text-xs text-amber-300 underline">Por revisar</Link>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03] xl:hidden">
            {filas.slice(0, limite).map(({ x, s }) => (
              <li key={x.id}><Link {...ficha(x.id)} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span><span className="block text-base font-medium">{x.nombre}</span><span className="block text-neutral-400">{s.j.entrada ? `${hora(s.j.entrada.min)} a ${s.j.salida ? hora(s.j.salida.min) : "…"}` : s.turno && `Turno ${textoTurno(s.turno)}`}</span>{s.retardo > 0 && <span className="block text-amber-300">{duracion(s.retardo)} tarde</span>}</span>
                <span className="shrink-0 text-right"><Etiqueta color={SITUACION[s.clave].color}>{SITUACION[s.clave].texto}</Etiqueta>{s.trabajado > 0 && <span className="mt-1 block font-semibold">{duracion(s.trabajado)}</span>}</span>
              </Link></li>
            ))}
          </ul>
          {filas.length > limite && <button type="button" onClick={() => setLimite(limite + 50)} className="mt-3 min-h-11 w-full cursor-pointer rounded-xl border border-white/15 text-sm hover:bg-white/5">Ver más ({limite} de {filas.length})</button>}
        </>
      )}
    </div>
  );
}
