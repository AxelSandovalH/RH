"use client";

import { useState } from "react";
import { VerDocumento } from "@/app/admin/empleados/_prototipo/ver-documento";
import { Etiqueta, Vacio } from "@/components/ui";
import { areaDe, empleadoDe, textoTurno, TEXTO_MARCA, TIPOS_DOC, enJornada, marcaVigente, nombreDe, resolver, resumenDia, turnoDe, useTienda, type Ajustes, type Estado, type Peticion, type TipoMarca } from "@/lib/prototipo/tienda";
import { aCampo, deCampo, duracion, fechaLarga, hora, momento } from "@/lib/prototipo/tiempo";

const TIPOS: Record<Peticion["tipo"], string> = { correccion: "Corrección", zona: "Fuera de zona", justificante: "Justificante", documento: "Documento" };
const COLOR = { pendiente: "ambar", aprobada: "verde", rechazada: "rojo" };
const TEXTO = { pendiente: "Pendiente", aprobada: "Aprobada", rechazada: "Rechazada" };

export function Peticiones() {
  const e = useTienda();
  const [ver, setVer] = useState<"pendientes" | "resueltas">("pendientes");
  const [tipo, setTipo] = useState<Peticion["tipo"] | "todas">("todas");
  const pendientes = e.peticiones.filter((p) => p.estado === "pendiente").length;
  const lista = e.peticiones
    .filter((p) => (p.estado === "pendiente") === (ver === "pendientes") && (tipo === "todas" || p.tipo === tipo))
    .sort((a, b) => (ver === "pendientes" ? a.creada - b.creada : (b.resuelta ?? 0) - (a.resuelta ?? 0)));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["pendientes", "resueltas"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={ver === v} onClick={() => setVer(v)} className={`min-h-11 cursor-pointer rounded-lg px-4 text-sm font-medium ${ver === v ? "bg-emerald-400/10 text-emerald-400" : "text-neutral-400 hover:bg-white/5"}`}>
              {v === "pendientes" ? `Pendientes (${pendientes})` : "Resueltas"}
            </button>
          ))}
        </div>
        <select aria-label="Tipo de petición" value={tipo} onChange={(ev) => setTipo(ev.target.value as typeof tipo)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-sm">
          <option value="todas">Todos los tipos</option>
          {Object.entries(TIPOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>
      <ul className="grid items-start gap-4 xl:grid-cols-2">
        {lista.map((p) => <Tarjeta key={p.id} e={e} p={p} />)}
      </ul>
      {lista.length === 0 && <Vacio>{ver === "pendientes" ? "No hay nada pendiente." : "Aún no hay peticiones resueltas."}</Vacio>}
    </>
  );
}

function Tarjeta({ e, p }: { e: Estado; p: Peticion }) {
  const [respuesta, setRespuesta] = useState("");
  const [error, setError] = useState(false);
  const turno = turnoDe(e, p.emp, p.fecha), j = resumenDia(e, p.emp, p.fecha).j, nota = e.marcas.find((m) => m.id === p.marcaId)?.nota;
  const actual = p.marca && marcaVigente(e, p.emp, p.fecha, p.marca, p.min);
  const rechazar = () => (respuesta.trim() ? resolver(p.id, false, respuesta.trim()) : setError(true));

  // Al aprobar, RH ve y puede cambiar las horas del día antes de guardarlas.
  const campos: TipoMarca[] = p.marca?.includes("descanso") ? ["entrada", p.marca, "salida"] : ["entrada", "salida"];
  const [aprobando, setAprobando] = useState(false);
  const [horas, setHoras] = useState<Partial<Record<TipoMarca, string>>>(() => Object.fromEntries(campos.map((t) => {
    const min = t === p.marca ? p.min : marcaVigente(e, p.emp, p.fecha, t)?.min;
    return [t, min === undefined ? "" : aCampo(min)];
  })));
  const ajustes = Object.fromEntries(campos.filter((t) => horas[t]).map((t) => [t, enJornada(e, p.emp, p.fecha, deCampo(horas[t]!))])) as Ajustes;
  const orden = ajustes.entrada === undefined || ajustes.salida === undefined || ajustes.salida > ajustes.entrada;
  const descanso = j.descansos.map((d) => ({ ini: p.marca === "ini_descanso" ? ajustes.ini_descanso ?? d.ini : d.ini, fin: p.marca === "fin_descanso" ? ajustes.fin_descanso ?? d.fin : d.fin }));
  const hueco = j.pares.slice(1).reduce((t, x, i) => t + x.entrada.min - (j.pares[i].salida?.min ?? x.entrada.min), 0); // entre los dos turnos de un doble
  const totalDia = ajustes.entrada === undefined || ajustes.salida === undefined ? null : Math.max(0, ajustes.salida - ajustes.entrada - hueco - descanso.reduce((t, d) => t + (d.fin ?? ajustes.salida!) - d.ini, 0));
  const guardar = () => resolver(p.id, true, respuesta.trim(), ajustes);
  const doc = e.documentos.find((d) => d.id === p.docId);
  const datos: [string, string][] = doc ? [["Archivo", doc.nombre]] : [["Día", fechaLarga(p.fecha)], ["Su turno", turno ? `${textoTurno(turno)}, ${turno.lugar}` : "Sin turno ese día"]];
  if (p.tipo === "correccion" && p.estado === "pendiente") datos.push(["Registro actual", actual && actual.id !== p.marcaId ? hora(actual.min) : "Sin registro"]);
  if (p.tipo === "zona" && nota) datos.push(["Ubicación", nota]);
  if (!doc) datos.push(["Motivo", p.motivo]);

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{nombreDe(p.emp)}</h2>
          <p className="text-sm text-neutral-400">{areaDe(e, empleadoDe(e, p.emp).area)}. {TIPOS[p.tipo]}, enviada el {momento(p.creada)}</p>
        </div>
        <Etiqueta color={COLOR[p.estado]}>{TEXTO[p.estado]}</Etiqueta>
      </div>
      <p className="text-xl font-semibold tracking-tight">
        {doc ? TIPOS_DOC[doc.tipo] : p.tipo === "justificante" ? "Justificar la falta" : `${TEXTO_MARCA[p.marca!]} a las ${hora(p.min!)}`}
      </p>
      <dl className="flex flex-col gap-1 text-sm">
        {datos.map(([que, valor]) => <div key={que} className="flex gap-3"><dt className="w-28 shrink-0 text-neutral-400">{que}</dt><dd className="min-w-0 break-words">{valor}</dd></div>)}
      </dl>
      {p.visto && <p className={`rounded-lg px-3 py-2 text-sm ${p.visto.ok ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-300/10 text-amber-200"}`}>{p.visto.quien}, encargado: {p.visto.ok ? "de acuerdo" : "no coincide"}{p.visto.nota && `. ${p.visto.nota}`}</p>}
      {doc && <VerDocumento e={e} d={doc} quien="RH" />}
      {p.archivo && (
        <div className="text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.imagen && <img src={p.imagen} alt={`Justificante de ${nombreDe(p.emp)}`} className="mb-2 max-h-56 rounded-lg border border-white/10" />}
          <p className="break-all text-neutral-400">Archivo: {p.archivo}</p>
        </div>
      )}
      {p.estado === "pendiente" ? (
        <div className="mt-auto flex flex-col gap-3">
          {aprobando && (
            <fieldset className="rounded-xl border border-emerald-400/40 bg-emerald-400/5 p-4">
              <legend className="px-1 text-sm font-semibold text-emerald-400">Así quedará el día</legend>
              <div className="flex flex-wrap gap-3">
                {campos.map((t) => (
                  <label key={t} className="flex flex-col gap-1 text-sm text-neutral-300">{TEXTO_MARCA[t]}
                    <input type="time" value={horas[t] ?? ""} onChange={(ev) => setHoras({ ...horas, [t]: ev.target.value })} className="min-h-11 rounded-lg border border-white/20 bg-[#111] px-3 text-base text-neutral-100" />
                  </label>
                ))}
              </div>
              {orden ? <p className="mt-3 text-sm text-neutral-300">{totalDia === null ? "Falta una hora para calcular el total." : <>Total trabajado: <strong>{duracion(totalDia)}</strong></>}</p>
                : <p role="alert" className="mt-3 text-sm text-red-400">La salida debe ser después de la entrada.</p>}
            </fieldset>
          )}
          <label className="flex flex-col gap-1 text-sm text-neutral-400">Respuesta para {nombreDe(p.emp).split(" ")[0]}
            <input value={respuesta} onChange={(ev) => { setRespuesta(ev.target.value); setError(false); }} placeholder={aprobando ? "Opcional" : "Opcional al aprobar, obligatoria al rechazar"} className="min-h-11 rounded-lg border border-white/15 bg-transparent px-3 text-neutral-100" />
          </label>
          {error && <p role="alert" className="text-sm text-red-400">Escribe por qué la rechazas, para que la persona lo sepa.</p>}
          <div className="flex flex-wrap gap-2">
            {aprobando ? (
              <>
                <button type="button" disabled={!orden || !horas[p.marca!]} onClick={guardar} className="min-h-11 cursor-pointer rounded-lg bg-emerald-400 px-5 text-sm font-semibold text-neutral-950 hover:bg-emerald-300 disabled:cursor-default disabled:opacity-40">Guardar y aprobar</button>
                <button type="button" onClick={() => setAprobando(false)} className="min-h-11 cursor-pointer rounded-lg border border-white/15 px-5 text-sm hover:bg-white/5">Volver</button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => (p.tipo === "justificante" || doc ? resolver(p.id, true, respuesta.trim()) : setAprobando(true))} className="min-h-11 cursor-pointer rounded-lg bg-emerald-400 px-5 text-sm font-semibold text-neutral-950 hover:bg-emerald-300">Aprobar</button>
                <button type="button" onClick={rechazar} className="min-h-11 cursor-pointer rounded-lg border border-white/15 px-5 text-sm hover:bg-white/5">Rechazar</button>
              </>
            )}
          </div>
        </div>
      ) : (
        <p className="border-t border-white/10 pt-3 text-sm">{p.ajuste && <span className="block text-sky-300">Se cambió al aprobar: {p.ajuste}</span>}{p.respuesta || "Sin comentarios"}<span className="block text-neutral-400">Resuelta el {momento(p.resuelta!)}</span></p>
      )}
    </li>
  );
}
