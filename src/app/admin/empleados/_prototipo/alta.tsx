"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Titulo } from "@/components/ui";
import { DOCS_PEDIBLES, LUGARES, SIN_TALLAS, TIPOS_DOC, TOPE_SEMANAL, darDeAlta, invitacionVigente, minutosTurno, siguienteNumero, type Empleado, type Estado, type TipoDoc, type Turno } from "@/lib/prototipo/tienda";
import { DIA, deCampo, duracion, fechaDe } from "@/lib/prototipo/tiempo";
import { BORDE, Codigo, VERDE } from "./celular";

export const CAMPO = "min-h-11 w-full rounded-lg border border-white/15 bg-[#111] px-3 text-base text-neutral-100";
export const curpValida = (c: string) => /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z0-9]\d$/.test(c);
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const PASOS = ["Datos", "Horario", "Documentos", "Celular"];

/** Datos de la persona; los usan el alta y la ficha. */
export function CamposEmpleado({ e, x, cambiar, fijo }: { e: Estado; x: Empleado; cambiar: (x: Empleado) => void; fijo?: boolean }) {
  const campo = (k: keyof Empleado, etiqueta: string, extra: Record<string, unknown> = {}) => (
    <label className="flex flex-col gap-1 text-sm text-neutral-300">{etiqueta}
      <input value={x[k] as string} onChange={(ev) => cambiar({ ...x, [k]: k === "curp" ? ev.target.value.toUpperCase().trim() : ev.target.value })} className={CAMPO} {...extra} />
    </label>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {campo("nombre", "Nombre completo", { required: true, autoFocus: !fijo })}
      {campo("puesto", "Puesto", { required: true })}
      {campo("servicio", "Servicio")}
      {campo("cliente", "Cliente o punto")}
      {campo("id", "Número de empleado", { required: true, disabled: fijo })}
      {campo("telefono", "Teléfono celular (para mandarle su código)", { type: "tel" })}
      <div>
        {campo("curp", "CURP", { maxLength: 18, placeholder: "18 letras y números" })}
        {x.curp && !x.curp.startsWith("[") && !curpValida(x.curp) && <p className="mt-1 text-sm text-amber-300">No parece una CURP válida. Revísala.</p>}
      </div>
      {campo("ingreso", "Fecha de ingreso", { type: "date", required: true })}
      <label className="flex flex-col gap-1 text-sm text-neutral-300">Área
        <select value={x.area} onChange={(ev) => cambiar({ ...x, area: ev.target.value })} className={CAMPO}>{e.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-neutral-300">Lugar de trabajo
        <select value={x.lugar} onChange={(ev) => cambiar({ ...x, lugar: ev.target.value })} className={CAMPO}>{LUGARES.map((l) => <option key={l}>{l}</option>)}</select>
      </label>
      <label className="flex cursor-pointer items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" checked={!!x.encargado} onChange={(ev) => cambiar({ ...x, encargado: ev.target.checked || undefined })} className="mt-0.5 size-5 accent-emerald-400" />
        <span><span className="block">Encargado de su área</span><span className="text-neutral-400">Desde su app hace el horario de su equipo. No ve CURP, contratos ni expedientes.</span></span>
      </label>
    </div>
  );
}

export function Alta({ e, salir }: { e: Estado; salir: (emp?: string) => void }) {
  const [paso, setPaso] = useState(0);
  const [x, setX] = useState<Empleado>(() => ({ id: siguienteNumero(e), nombre: "", puesto: "", servicio: "", cliente: "", tallas: SIN_TALLAS, rostro: false, area: e.areas[0].id, curp: "", telefono: "", lugar: LUGARES[0], ingreso: fechaDe(e.ahora) }));
  const [dias, setDias] = useState([true, true, true, true, true, false, false]);
  const [horas, setHoras] = useState({ ini: "08:00", fin: "17:00" });
  const [docs, setDocs] = useState<TipoDoc[]>(["curp", "fiscal", "domicilio"]);
  const [conHorario, setConHorario] = useState(true);
  const repetido = paso === 0 && e.empleados.some((y) => y.id === x.id.trim());
  const ini = horas.ini ? deCampo(horas.ini) : 0, fin0 = horas.fin ? deCampo(horas.fin) : 0, turno: Turno = { ini, fin: fin0 < ini ? fin0 + DIA : fin0, lugar: x.lugar, tramos: [{ ini, fin: fin0 < ini ? fin0 + DIA : fin0, area: x.area }] };
  const malo = !horas.ini || !horas.fin || ini === fin0 || !dias.some(Boolean), total = minutosTurno(turno) * dias.filter(Boolean).length;
  const invitacion = paso === 3 ? invitacionVigente(e, x.id) : undefined;
  const terminar = () => { darDeAlta(x, docs, conHorario ? dias.map((d) => (d ? { ...turno } : null)) : null); setPaso(3); };

  return (
    <>
      {paso < 3 && <button type="button" onClick={() => (paso ? setPaso(paso - 1) : salir())} className="mb-3 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-neutral-300"><ChevronLeft size={18} aria-hidden /> {paso ? PASOS[paso - 1] : "Empleados"}</button>}
      <Titulo descripcion={paso === 3 ? "Ya aparece en Horarios y Avisos." : "Datos, horario y documentos en una sola vez."}>{paso === 3 ? `${x.nombre} ya está de alta` : "Nuevo empleado"}</Titulo>
      <ol className="mb-6 grid max-w-3xl grid-cols-4 gap-2 text-sm">
        {PASOS.map((p, i) => <li key={p} aria-current={i === paso ? "step" : undefined} className={`border-t-4 pt-2 ${i <= paso ? "border-emerald-400" : "border-white/15 text-neutral-500"}`}>{p}</li>)}
      </ol>

      <div className="max-w-3xl">
        {paso === 0 && (
          <form onSubmit={(ev) => { ev.preventDefault(); if (!repetido) { setX({ ...x, id: x.id.trim(), nombre: x.nombre.trim(), puesto: x.puesto.trim() }); setPaso(1); } }}>
            <CamposEmpleado e={e} x={x} cambiar={setX} />
            {repetido && <p role="alert" className="mt-3 text-sm text-red-400">Ese número ya lo tiene {e.empleados.find((y) => y.id === x.id.trim())!.nombre}.</p>}
            <p className="mt-3 text-sm text-neutral-400">La CURP, el teléfono y las tallas se pueden agregar después en su ficha.</p>
            <button type="submit" disabled={!x.nombre.trim() || !x.puesto.trim() || !x.id.trim() || repetido} className={`${VERDE} mt-5 disabled:opacity-40`}>Continuar</button>
          </form>
        )}

        {paso === 1 && (
          <div className="flex flex-col gap-5">
            <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" checked={conHorario} onChange={() => setConHorario(!conHorario)} className="size-5 accent-emerald-400" /> Asignar su horario ahora</label>
            {conHorario && (
              <>
                <fieldset><legend className="mb-2 text-sm text-neutral-300">Días que trabaja</legend>
                  <div className="flex flex-wrap gap-2">{DIAS.map((d, i) => <button key={d} type="button" aria-pressed={dias[i]} onClick={() => setDias(dias.map((v, k) => (k === i ? !v : v)))} className={`min-h-11 min-w-14 cursor-pointer rounded-lg border px-3 text-sm ${dias[i] ? "border-emerald-400 bg-emerald-400/15 font-semibold text-emerald-300" : "border-white/15 text-neutral-400"}`}>{d}</button>)}</div>
                </fieldset>
                <div className="grid max-w-sm grid-cols-2 gap-4">
                  {(["ini", "fin"] as const).map((k) => <label key={k} className="flex flex-col gap-1 text-sm text-neutral-300">{k === "ini" ? "Entrada" : "Salida"}<input type="time" value={horas[k]} onChange={(ev) => setHoras({ ...horas, [k]: ev.target.value })} className={CAMPO} /></label>)}
                </div>
                {malo ? <p role="alert" className="text-sm text-red-400">Elige al menos un día y horas distintas de entrada y salida.</p>
                  : <p className={`text-sm ${total > TOPE_SEMANAL ? "text-amber-300" : "text-neutral-400"}`}>{duracion(total)} por semana{turno.fin > DIA && ", turno nocturno"}.{total > TOPE_SEMANAL && ` Pasa del máximo ordinario de ${duracion(TOPE_SEMANAL)}.`} Se publica para esta semana y la próxima; los cambios se hacen en Horarios.</p>}
              </>
            )}
            <button type="button" disabled={conHorario && malo} onClick={() => setPaso(2)} className={`${VERDE} self-start disabled:opacity-40`}>{conHorario ? "Continuar" : "Continuar sin horario"}</button>
          </div>
        )}

        {paso === 2 && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-neutral-300">¿Qué documentos le pides? Los sube desde su celular, y tú los revisas en Peticiones.</p>
            <ul className="divide-y divide-white/10 rounded-xl border border-white/10">
              {DOCS_PEDIBLES.map((t) => <li key={t}><label className="flex min-h-12 cursor-pointer items-center gap-3 px-4"><input type="checkbox" checked={docs.includes(t)} onChange={() => setDocs(docs.includes(t) ? docs.filter((d) => d !== t) : [...docs, t])} className="size-5 accent-emerald-400" />{TIPOS_DOC[t]}</label></li>)}
            </ul>
            <p className="text-sm text-neutral-400">Pide solo los que de verdad necesites. El contrato lo subes tú en su expediente.</p>
            <button type="button" onClick={terminar} className={`${VERDE} self-start`}>Dar de alta</button>
          </div>
        )}

        {paso === 3 && (
          <div className="flex flex-col gap-4">
            <p className="text-neutral-300">Falta un paso: mándale este código para que ligue su celular.</p>
            {invitacion && <Codigo emp={x.id} codigo={invitacion.codigo} vence={invitacion.vence} cambio={false} />}
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => salir(x.id)} className={VERDE}>Ver su ficha</button><button type="button" onClick={() => salir()} className={BORDE}>Terminar</button></div>
          </div>
        )}
      </div>
    </>
  );
}
