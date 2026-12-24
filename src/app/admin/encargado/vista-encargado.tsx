"use client";

import Link from "next/link";
import { useState } from "react";
import { Titulo } from "@/components/ui";
import { activos, areaDe, cambiar, empleadoDe, useTienda } from "@/lib/prototipo/tienda";
import { App } from "../trabajador/vista-trabajador";
import { Celular } from "../trabajador/celular";
import { MiEquipo } from "./mi-equipo";

/** Lo que ve un encargado: su app de trabajador con la pestaña "Equipo", o la versión de computadora. */
export function VistaEncargado() {
  const e = useTienda(), encargados = activos(e).filter((x) => x.encargado);
  const [modo, setModo] = useState<"celular" | "compu">("celular");
  const emp = encargados.some((x) => x.id === e.encargado) ? e.encargado : encargados[0]?.id;
  if (!emp) return <p className="text-neutral-400">Aún no hay encargados. Nombra uno en su ficha de empleado.</p>;
  // Las pantallas del trabajador usan `e.yo`; aquí se les da el encargado elegido.
  const suyo = { ...e, yo: emp, ingreso: false };
  const elegir = (
    <select aria-label="Ver como encargado" value={emp} onChange={(ev) => cambiar((x) => { x.encargado = ev.target.value; })} className="min-h-11 w-36 rounded-lg border border-white/15 bg-[#111] px-2 text-sm md:w-auto md:px-3">
      {encargados.map((x) => <option key={x.id} value={x.id}>{x.nombre}, {areaDe(e, x.area)}</option>)}
    </select>
  );
  return (
    <>
      <div className="hidden flex-wrap items-start justify-between gap-x-6 md:flex">
        <Titulo descripcion="Así vería cada encargado su app. Solo ve a la gente de su área. Prueba con datos inventados.">Encargado</Titulo>
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {elegir}
          <div className="flex rounded-lg border border-white/15 p-0.5">{([["celular", "Celular"], ["compu", "Computadora"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={modo === k} onClick={() => setModo(k)} className={`min-h-10 cursor-pointer rounded-md px-4 text-sm ${modo === k ? "bg-white/15 font-semibold" : "text-neutral-400"}`}>{t}</button>)}</div>
        </div>
      </div>
      {modo === "celular" || !empleadoDe(e, emp) ? (
        <Celular>
          <App key={emp} e={suyo} inicio="equipo" salida={<><span className="md:hidden">{elegir}</span><Link href="/admin" className="flex min-h-11 items-center px-1 text-sm font-medium text-neutral-400 md:hidden">Salir</Link></>} />
        </Celular>
      ) : (
        <div className="flex max-w-6xl flex-col gap-5 rounded-2xl border-[6px] border-neutral-700 p-6 lg:p-8"><MiEquipo key={emp} e={suyo} /></div>
      )}
    </>
  );
}
