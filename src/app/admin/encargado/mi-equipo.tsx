"use client";

import { useState } from "react";
import { Etiqueta } from "@/components/ui";
import { SITUACION, TEXTO_MARCA, areaDe, darVisto, empleadoDe, funcionesDe, jornadaActual, nombreDe, publicarAviso, situacion, textoTurno, type Estado, type Peticion } from "@/lib/prototipo/tienda";
import { corto, equipoDe, estadoArea, responderPrestamo } from "@/lib/prototipo/horarios";
import { duracion, fechaCorta, fechaDe, fechaLarga, hora, lunesDe, momento, sumaDias } from "@/lib/prototipo/tiempo";
import { Cuadricula } from "../horarios/cuadricula";
import { BOTON, VERDE } from "../horarios/estilos";
import { CambiarSemana } from "../horarios/horarios";

const PESTANAS = ["Hoy", "Semana", "Pendientes", "Avisos"] as const;

/** Lo que puede hacer un encargado con su área. No muestra datos personales ni expedientes. */
export function MiEquipo({ e, compacto }: { e: Estado; compacto?: boolean }) {
  const yo = empleadoDe(e, e.yo), area = yo.area, actual = lunesDe(fechaDe(e.ahora)), siguiente = sumaDias(actual, 7);
  const [ver, setVer] = useState<(typeof PESTANAS)[number]>("Hoy");
  const [lunes, setLunes] = useState(() => (estadoArea(e, area, siguiente) === "publicado" ? actual : siguiente));
  const prestamos = e.prestamos.filter((p) => p.estado === "pendiente" && empleadoDe(e, p.emp).area === area);
  const peticiones = e.peticiones.filter((p) => p.estado === "pendiente" && p.tipo !== "documento" && !p.visto && p.emp !== e.yo && empleadoDe(e, p.emp).area === area);
  const pendientes = prestamos.length + peticiones.length;
  return (
    <>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{areaDe(e, area)}</h1>
        <p className="mt-1 text-neutral-400">{equipoDe(e, area).length} personas a tu cargo</p>
      </div>
      <div className={`grid grid-cols-4 gap-1 rounded-xl bg-white/[0.06] p-1 ${compacto ? "" : "max-w-xl"}`}>
        {PESTANAS.map((t) => <button key={t} type="button" aria-pressed={ver === t} onClick={() => setVer(t)} className={`relative min-h-11 cursor-pointer rounded-lg text-sm ${compacto ? "px-0.5 tracking-tight" : "px-3"} ${ver === t ? "bg-emerald-400 font-semibold text-neutral-950" : "text-neutral-300"}`}>{t}{t === "Pendientes" && pendientes > 0 && <span className="absolute -top-1.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-amber-300 text-xs font-semibold text-neutral-950">{pendientes}</span>}</button>)}
      </div>

      {ver === "Hoy" && <Hoy e={e} area={area} />}
      {ver === "Semana" && (
        <div className="flex flex-col gap-4">
          <div className={compacto ? "" : "max-w-sm"}><CambiarSemana e={e} lunes={lunes} cambiar={setLunes} /></div>
          <Cuadricula key={area + lunes} e={e} area={area} lunes={lunes} quien="encargado" compacto={compacto} />
        </div>
      )}
      {ver === "Pendientes" && (
        <ul className={`grid items-start gap-3 ${compacto ? "" : "lg:grid-cols-2"}`}>
          {prestamos.map((p) => {
            const t = e.turnos.find((x) => x.id === p.turno)!;
            return (
              <li key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Etiqueta color="azul">Préstamo</Etiqueta>
                <h2 className="mt-2 font-semibold">{areaDe(e, p.aArea)} pide a {nombreDe(p.emp)}</h2>
                <p className="text-sm text-neutral-300">{fechaLarga(p.fecha)}, {corto(t)} ({hora(t.ini)} a {hora(t.fin)})</p>
                <div className="mt-3 flex gap-2"><button type="button" onClick={() => responderPrestamo(p.id, true)} className={VERDE}>Prestar</button><button type="button" onClick={() => responderPrestamo(p.id, false)} className={BOTON}>No puedo</button></div>
              </li>
            );
          })}
          {peticiones.map((p) => <Revisar key={p.id} e={e} p={p} />)}
          {pendientes === 0 && <li className="rounded-2xl border border-white/10 p-6 text-center text-neutral-400">No tienes nada pendiente.</li>}
        </ul>
      )}
      {ver === "Avisos" && <AvisarEquipo e={e} area={area} />}
    </>
  );
}

function Hoy({ e, area }: { e: Estado; area: string }) {
  const filas = equipoDe(e, area).filter((x) => x.id !== e.yo).map((x) => ({ x, s: situacion(e, x.id, jornadaActual(e, x.id).fecha) })), cuantos = (...c: string[]) => filas.filter((f) => c.includes(f.s.clave)).length;
  const orden = [...filas].sort((a, b) => Number(b.s.clave === "tarde") - Number(a.s.clave === "tarde") || Number(a.s.clave === "libre") - Number(b.s.clave === "libre") || (a.s.turno?.ini ?? 0) - (b.s.turno?.ini ?? 0));
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <dl className="grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">{[["Trabajando", cuantos("turno", "descanso"), "text-emerald-400"], ["No llegan", cuantos("tarde", "falta"), "text-amber-300"], ["Por llegar", cuantos("por_llegar", "entre"), ""]].map(([q, n, c]) => <div key={q} className="flex flex-col-reverse p-4"><dt className="text-sm text-neutral-400">{q}</dt><dd className={`text-3xl font-semibold ${n ? c : ""}`}>{n}</dd></div>)}</dl>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {orden.map(({ x, s }) => (
          <li key={x.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0"><span className="block truncate font-medium">{x.nombre}</span><span className="block text-sm text-neutral-400">{s.turno ? textoTurno(s.turno) : x.puesto}{funcionesDe(s.turno) && `, como ${funcionesDe(s.turno)}`}</span>{s.demora > 0 && <span className="block text-sm text-amber-300">Lleva {duracion(s.demora)} de retraso</span>}{s.retardo > 0 && <span className="block text-sm text-amber-300">Llegó {duracion(s.retardo)} tarde</span>}</span>
            <span className="shrink-0"><Etiqueta color={SITUACION[s.clave].color}>{SITUACION[s.clave].texto}</Etiqueta></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Revisar({ e, p }: { e: Estado; p: Peticion }) {
  const [nota, setNota] = useState("");
  return (
    <li className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <Etiqueta color="ambar">{p.tipo === "justificante" ? "Justificante" : p.tipo === "zona" ? "Fuera de zona" : "Corrección"}</Etiqueta>
      <h2 className="mt-2 font-semibold">{nombreDe(p.emp)}</h2>
      <p className="text-sm text-neutral-300">{p.tipo === "justificante" ? `Faltó el ${fechaCorta(p.fecha)}` : `${TEXTO_MARCA[p.marca!]} a las ${hora(p.min!)}, ${fechaCorta(p.fecha)}`}</p>
      {p.motivo && p.tipo !== "justificante" && <p className="text-sm text-neutral-400">{p.motivo}</p>}
      <input aria-label={`Nota para RH sobre ${nombreDe(p.emp)}`} value={nota} onChange={(ev) => setNota(ev.target.value)} placeholder="Nota para RH (opcional)" className="mt-3 min-h-11 w-full rounded-lg border border-white/15 bg-transparent px-3 text-base" />
      <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => darVisto(p.id, true, nombreDe(e.yo), nota.trim())} className={VERDE}>Estoy de acuerdo</button><button type="button" onClick={() => darVisto(p.id, false, nombreDe(e.yo), nota.trim())} className={BOTON}>No coincide</button></div>
      <p className="mt-2 text-sm text-neutral-500">Tu opinión le llega a RH, que decide.</p>
    </li>
  );
}

function AvisarEquipo({ e, area }: { e: Estado; area: string }) {
  const [titulo, setTitulo] = useState(""), [texto, setTexto] = useState(""), [importante, setImportante] = useState(false);
  const campo = "rounded-xl border border-white/25 bg-[#111] px-4 py-3 text-base", equipo = equipoDe(e, area);
  const avisos = e.avisos.filter((a) => a.area === area && !a.retirado).sort((a, b) => b.creado - a.creado);
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <form onSubmit={(ev) => { ev.preventDefault(); publicarAviso(titulo.trim(), texto.trim(), importante, area); setTitulo(""); setTexto(""); setImportante(false); }} className="flex flex-col gap-3">
        <input aria-label="Título del aviso" required maxLength={60} value={titulo} onChange={(ev) => setTitulo(ev.target.value)} placeholder="Título" className={campo} />
        <textarea aria-label="Mensaje" required maxLength={280} rows={3} value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Mensaje para tu equipo" className={campo} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={importante} onChange={() => setImportante(!importante)} className="size-5 accent-emerald-400" /> Importante: manda notificación</label>
        <button type="submit" disabled={!titulo.trim() || !texto.trim()} className={VERDE}>Avisar a {equipo.length} personas</button>
      </form>
      <ul className="flex flex-col gap-3">
        {avisos.map((a) => <li key={a.id} className="rounded-2xl border border-white/10 p-4"><p className="font-semibold break-words">{a.titulo}</p><p className="text-sm break-words text-neutral-300">{a.texto}</p><p className="mt-1 text-sm text-neutral-400">{momento(a.creado)}. Enterados: {equipo.filter((x) => a.leidos.includes(x.id)).length} de {equipo.length}</p></li>)}
        {avisos.length === 0 && <li className="text-sm text-neutral-400">Solo tu equipo verá lo que publiques aquí.</li>}
      </ul>
    </div>
  );
}
