"use client";

import { useState } from "react";
import { Etiqueta, Vacio } from "@/components/ui";
import { TEXTO_MARCA, nombreDe, resolver, resumenDia, turnoDe, useTienda, type Estado, type Peticion } from "@/lib/prototipo/tienda";
import { fechaLarga, hora, momento } from "@/lib/prototipo/tiempo";

const TIPOS: Record<Peticion["tipo"], string> = { correccion: "Corrección", zona: "Fuera de zona", justificante: "Justificante" };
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
      <ul className="grid gap-4 xl:grid-cols-2">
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
  const actual = p.marca === "entrada" ? j.entrada : p.marca === "salida" ? j.salida : undefined;
  const responder = (aprobar: boolean) => {
    if (!aprobar && !respuesta.trim()) { setError(true); return; }
    resolver(p.id, aprobar, respuesta.trim());
  };
  const datos: [string, string][] = [["Día", fechaLarga(p.fecha)], ["Su turno", turno ? `${hora(turno.ini)} a ${hora(turno.fin)}, ${turno.lugar}` : "Sin turno ese día"]];
  if (p.tipo === "correccion" && p.estado === "pendiente") datos.push(["Registro actual", p.marca?.includes("descanso") ? "Ver el día completo" : actual ? hora(actual.min) : "Sin registro"]);
  if (p.tipo === "zona" && nota) datos.push(["Ubicación", nota]);
  datos.push(["Motivo", p.motivo]);

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{nombreDe(p.emp)}</h2>
          <p className="text-sm text-neutral-400">{TIPOS[p.tipo]}, enviada el {momento(p.creada)}</p>
        </div>
        <Etiqueta color={COLOR[p.estado]}>{TEXTO[p.estado]}</Etiqueta>
      </div>
      <p className="text-xl font-semibold tracking-tight">
        {p.tipo === "justificante" ? "Justificar la falta" : `${TEXTO_MARCA[p.marca!]} a las ${hora(p.min!)}`}
      </p>
      <dl className="flex flex-col gap-1 text-sm">
        {datos.map(([que, valor]) => <div key={que} className="flex gap-3"><dt className="w-28 shrink-0 text-neutral-400">{que}</dt><dd className="min-w-0 break-words">{valor}</dd></div>)}
      </dl>
      {p.archivo && (
        <div className="text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.imagen && <img src={p.imagen} alt={`Justificante de ${nombreDe(p.emp)}`} className="mb-2 max-h-56 rounded-lg border border-white/10" />}
          <p className="break-all text-neutral-400">Archivo: {p.archivo}</p>
        </div>
      )}
      {p.estado === "pendiente" ? (
        <div className="mt-auto flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm text-neutral-400">Respuesta para {nombreDe(p.emp).split(" ")[0]}
            <input value={respuesta} onChange={(ev) => { setRespuesta(ev.target.value); setError(false); }} placeholder="Opcional al aprobar, obligatoria al rechazar" className="min-h-11 rounded-lg border border-white/15 bg-transparent px-3 text-neutral-100" />
          </label>
          {error && <p role="alert" className="text-sm text-red-400">Escribe por qué la rechazas, para que la persona lo sepa.</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => responder(true)} className="min-h-11 cursor-pointer rounded-lg bg-emerald-400 px-5 text-sm font-semibold text-neutral-950 hover:bg-emerald-300">Aprobar</button>
            <button type="button" onClick={() => responder(false)} className="min-h-11 cursor-pointer rounded-lg border border-white/15 px-5 text-sm hover:bg-white/5">Rechazar</button>
          </div>
        </div>
      ) : (
        <p className="border-t border-white/10 pt-3 text-sm">{p.respuesta || "Sin comentarios"}<span className="block text-neutral-400">Resuelta el {momento(p.resuelta!)}</span></p>
      )}
    </li>
  );
}
