"use client";

import { useActionState } from "react";
import { DIAS, type Horario } from "@/lib/asistencia";
import type { ResultadoAccion } from "../empleados/acciones";
import { asignarHorario, crearHorario } from "./acciones";

const CAMPO = "w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm";
const BOTON = "rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-emerald-300 disabled:opacity-60";

function Mensaje({ estado }: { estado: ResultadoAccion }) {
  return estado && <p role="status" className={`text-sm ${estado.ok ? "text-emerald-400" : "text-red-400"}`}>{estado.mensaje}</p>;
}

export function FormHorario() {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(crearHorario, null);
  return (
    <form action={accion} className="grid gap-3 text-sm text-neutral-400">
      <label>Nombre<input name="nombre" required placeholder="Ej. Matutino" className={`${CAMPO} mt-1 text-neutral-100`} /></label>
      <div className="grid grid-cols-3 gap-3">
        <label>Entrada<input name="hora_entrada" type="time" required defaultValue="08:00" className={`${CAMPO} mt-1 text-neutral-100`} /></label>
        <label>Salida<input name="hora_salida" type="time" required defaultValue="17:00" className={`${CAMPO} mt-1 text-neutral-100`} /></label>
        <label>Tolerancia<input name="tolerancia_min" type="number" min={0} max={120} required defaultValue={10} className={`${CAMPO} mt-1 text-neutral-100`} /></label>
      </div>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1">Días</legend>
        {DIAS.map((d, i) => (
          <label key={d} className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 has-checked:border-emerald-400 has-checked:text-emerald-400 has-focus-visible:outline-2 has-focus-visible:outline-emerald-400">
            <input type="checkbox" name="dias" value={i + 1} defaultChecked={i < 5} className="sr-only" />{d}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={enviando} className={BOTON}>{enviando ? "Guardando…" : "Crear horario"}</button>
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}

/** Con `empleados` se eligen personas; con `idEmpleado` se asigna sólo a esa. */
export function FormAsignar({ horarios, hoy, empleados, idEmpleado }: {
  horarios: Pick<Horario, "id" | "nombre">[]; hoy: string; empleados?: { id_empleado: string; nombre: string; horario: string | null }[]; idEmpleado?: string;
}) {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(asignarHorario, null);
  return (
    <form action={accion} className="grid gap-3 text-sm text-neutral-400">
      {idEmpleado && <input type="hidden" name="id_empleado" value={idEmpleado} />}
      {empleados && (
        <ul className="max-h-72 divide-y divide-white/10 overflow-y-auto">
          {empleados.map((e) => (
            <li key={e.id_empleado}>
              <label className="flex cursor-pointer items-center gap-3 py-2">
                <input type="checkbox" name="id_empleado" value={e.id_empleado} className="accent-emerald-400" />
                <span className="flex-1 text-neutral-100">{e.nombre}</span>
                <span className="text-xs">{e.horario ?? "Sin horario"}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label>Horario
          <select name="horario_id" className={`${CAMPO} mt-1 text-neutral-100`}>
            {horarios.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}
            <option value="">Sin horario</option>
          </select>
        </label>
        <label>Desde<input name="desde" type="date" required defaultValue={hoy} className={`${CAMPO} mt-1 text-neutral-100`} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={enviando} className={BOTON}>{enviando ? "Guardando…" : "Asignar"}</button>
        <Mensaje estado={estado} />
      </div>
    </form>
  );
}
