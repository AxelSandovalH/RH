"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Etiqueta, Titulo } from "@/components/ui";
import { textoTurno, SITUACION, activos, celularActivo, docsPorEntregar, jornadaActual, pedirFicha, salidaPendiente, situacion, useTienda, type Situacion } from "@/lib/prototipo/tienda";
import { duracion, fechaDe, fechaLarga, hora, lunesDe, sumaDias } from "@/lib/prototipo/tiempo";

const ORDEN: Situacion[] = ["tarde", "falta", "sin_salida", "turno", "descanso", "entre", "por_llegar", "termino", "justificada", "libre"];

/** El día de hoy en una pantalla: cómo va el equipo y qué falta resolver. */
export function InicioVivo() {
  const e = useTienda(), equipo = activos(e), hoy = fechaDe(e.ahora), proxima = sumaDias(lunesDe(hoy), 7);
  const [area, setArea] = useState("");
  const filas = equipo.filter((x) => !area || x.area === area).map((x) => ({ x, s: situacion(e, x.id, jornadaActual(e, x.id).fecha) })).sort((a, b) => ORDEN.indexOf(a.s.clave) - ORDEN.indexOf(b.s.clave) || a.x.nombre.localeCompare(b.x.nombre));
  const cuantos = (...c: Situacion[]) => filas.filter((f) => c.includes(f.s.clave)).length;
  const conTurno = filas.length - cuantos("libre");
  const cifras: [string, string | number, string][] = [
    ["Trabajando ahora", cuantos("turno", "descanso"), "text-emerald-400"], ["No han llegado", cuantos("tarde", "falta"), cuantos("tarde", "falta") ? "text-amber-300" : ""],
    ["Por llegar", cuantos("por_llegar", "entre"), ""], ["Terminaron", cuantos("termino"), ""],
  ];
  const pendientes = e.peticiones.filter((p) => p.estado === "pendiente");
  const sinSalida = equipo.filter((x) => { const p = salidaPendiente(e, x.id); return p?.vencida && p.fecha < hoy; }).length;
  const resolver: [string, number, string][] = ([
    ["Peticiones por revisar", pendientes.length, "/admin/peticiones"],
    ["Personas con una salida sin registrar", sinSalida, "/admin/asistencia"],
    ["Sin horario la próxima semana", equipo.filter((x) => !e.horarios[x.id][proxima]?.dias).length, "/admin/horarios"],
    ["Sin celular ligado", equipo.filter((x) => !celularActivo(e.accesos[x.id])).length, "/admin/empleados"],
    ["Con documentos por entregar", equipo.filter((x) => docsPorEntregar(e, x.id).length).length, "/admin/empleados"],
  ] as [string, number, string][]).filter(([, n]) => n > 0);

  return (
    <div className="max-w-6xl">
      <Titulo descripcion={`${fechaLarga(hoy)}, ${hora(e.ahora % 1440)} Prueba con datos inventados.`}>Inicio</Titulo>
      <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map(([q, n, color]) => <div key={q} className="flex flex-col-reverse justify-end rounded-2xl border border-white/10 bg-white/[0.03] p-5"><dt className="text-sm text-neutral-400">{q}</dt><dd className={`text-4xl font-semibold tracking-tight tabular-nums ${color}`}>{n}</dd></div>)}
      </dl>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.03]">
          <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-3"><h2 className="text-lg font-semibold">Tu equipo hoy</h2><span className="flex items-center gap-3 text-sm text-neutral-400">{conTurno} con turno<select aria-label="Área" value={area} onChange={(ev) => setArea(ev.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-2 text-neutral-100"><option value="">Todas las áreas</option>{e.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></span></div>
          <ul className="max-h-[640px] divide-y divide-white/10 overflow-y-auto">
            {filas.filter((f) => f.s.clave !== "libre").map(({ x, s }) => (
              <li key={x.id}>
                <Link href="/admin/empleados" onClick={() => pedirFicha(x.id)} className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-2.5 hover:bg-white/[0.04] sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_8.5rem]">
                  <span className="min-w-0"><span className="block truncate font-medium">{x.nombre}</span><span className="block truncate text-sm text-neutral-400">{s.turno ? textoTurno(s.turno) : "Hoy no trabaja"}</span></span>
                  <span className="hidden text-sm text-neutral-300 sm:block">
                    {s.clave === "tarde" ? `Lleva ${duracion(s.demora)} de retraso` : s.clave === "termino" ? `Salió a las ${hora(s.j.salida!.min)}` : s.j.entrada ? `Entró a las ${hora(s.j.entrada.min)}` : ""}
                    {s.retardo > 0 && <span className="block text-amber-300">{duracion(s.retardo)} tarde</span>}
                  </span>
                  <span><Etiqueta color={SITUACION[s.clave].color}>{SITUACION[s.clave].texto}</Etiqueta></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-white/10 bg-white/[0.03]">
          <h2 className="px-5 pt-5 pb-3 text-lg font-semibold">Por resolver</h2>
          <ul className="divide-y divide-white/10">
            {resolver.map(([q, n, href]) => <li key={q}><Link href={href} className="flex min-h-14 items-center gap-3 px-5 py-2.5 text-sm hover:bg-white/[0.04]"><span className="w-7 shrink-0 text-xl font-semibold text-amber-300 tabular-nums">{n}</span><span className="flex-1">{q}</span><ChevronRight size={16} aria-hidden className="shrink-0 text-neutral-500" /></Link></li>)}
            {resolver.length === 0 && <li className="px-5 pb-5 text-sm text-neutral-400">Todo al corriente.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
