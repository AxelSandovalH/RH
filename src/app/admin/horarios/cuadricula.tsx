"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, Plus, Undo2 } from "lucide-react";
import { TOPE_SEMANAL, areaDe, minutosTurno, tramosDe, type Empleado, type Estado, type TurnoGuardado } from "@/lib/prototipo/tienda";
import { cobertura, copiarSemana, corto, crearTurno, equipoDe, estadoArea, fotoDe, guardarPlantilla, huecos, ocupado, pedirGente, pedirPrestamo, pintar, prestadosA, publicarArea, restaurar, revisar, semanaEnCurso, usarPlantilla, type Celda, type Foto, type Quien } from "@/lib/prototipo/horarios";
import { DIA, deCampo, diaCorto, duracion, fechaDe, hora, numDia, semanaDe } from "@/lib/prototipo/tiempo";

export const BOTON = "min-h-11 cursor-pointer rounded-lg border border-white/15 px-4 text-sm hover:bg-white/5 disabled:cursor-default disabled:opacity-40";
export const VERDE = "min-h-11 cursor-pointer rounded-lg bg-emerald-400 px-4 text-sm font-semibold text-neutral-950 hover:bg-emerald-300 disabled:cursor-default disabled:opacity-40";
const ELEGIDO = "outline-2 outline-offset-2 outline-emerald-400";
const CAMPO = "min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-base text-neutral-100";
/** Tres tonos según la hora de entrada; el número dice cuál turno es. */
const MOMENTOS = [
  { nombre: "Mañana", tono: "bg-[#4a4336] text-[#f3e8cf]" },
  { nombre: "Tarde", tono: "bg-[#2d4251] text-[#d8e9f5]" },
  { nombre: "Noche", tono: "bg-[#3b3553] text-[#e2dcf7]" },
];
const tonoDe = (t: { ini: number }) => MOMENTOS[t.ini >= 300 && t.ini < 720 ? 0 : t.ini >= 720 && t.ini < 1140 ? 1 : 2].tono;

/**
 * La semana de un área (o de toda la empresa, con `area` en null). Se elige un turno y se pinta:
 * en computadora se puede arrastrar; en celular se toca cada día.
 */
export function Cuadricula({ e, area, lunes, quien, compacto: celular }: { e: Estado; area: string | null; lunes: string; quien: Quien; compacto?: boolean }) {
  // Con poco ancho (ventana angosta o celular) se usan celdas chicas para que quepan los siete días.
  const caja = useRef<HTMLDivElement>(null), [angosto, setAngosto] = useState(false), compacto = celular || angosto;
  useEffect(() => {
    const o = new ResizeObserver(([x]) => setAngosto(x.contentRect.width < 760));
    if (caja.current) o.observe(caja.current);
    return () => o.disconnect();
  }, []);
  const equipo = equipoDe(e, area), prestados = prestadosA(e, area, lunes), fechas = semanaDe(lunes), hoy = fechaDe(e.ahora), pasada = fechas[6] < hoy;
  const [pincel, setPincel] = useState<string>(e.turnos[0].id); // id del turno, o "borrar"
  const [doble, setDoble] = useState(false), [elegidos, setElegidos] = useState<string[]>([]);
  const [fotos, setFotos] = useState<Foto[]>([]), [aviso, setAviso] = useState(""), [panel, setPanel] = useState<"" | "turno" | "plantilla" | "prestamo" | "gente">("");
  const trazo = useRef<{ modo: "poner" | "sumar" | "quitar" } | null>(null), porMouse = useRef(false);
  useEffect(() => {
    const soltar = () => { trazo.current = null; };
    window.addEventListener("pointerup", soltar);
    return () => window.removeEventListener("pointerup", soltar);
  }, []);
  const turno = e.turnos.find((t) => t.id === pincel) ?? null, estado = estadoArea(e, area, lunes);
  const recordar = (emps: string[]) => setFotos((f) => [...f.slice(-19), fotoDe(e, emps, lunes)]);

  function aplicar(celdas: Celda[], modo: "poner" | "sumar" | "quitar") {
    const choques = pintar(lunes, celdas, turno, modo);
    setAviso(choques ? `${choques === 1 ? "Un día no se puso" : `${choques} días no se pusieron`}: ya tiene un turno a esa hora.` : "");
  }
  /** Tocar una celda que ya tiene ese turno lo quita. */
  function empezar(emp: string, i: number) {
    const x = equipo.find((y) => y.id === emp)!, propios = tramosDe(semanaEnCurso(e, emp, lunes)[i]).filter((b) => (b.area ?? x.area) === x.area);
    const tiene = !!turno && propios.some((b) => b.ini === turno.ini && b.fin === turno.fin), modo = tiene && (doble || propios.length === 1) ? "quitar" : doble ? "sumar" : "poner";
    recordar(equipo.map((y) => y.id));
    trazo.current = { modo };
    aplicar([[emp, i]], modo);
  }
  const enBloque = (emps: string[], dias: number[]) => { recordar(equipo.map((y) => y.id)); aplicar(emps.flatMap((id) => dias.map((i): Celda => [id, i])), doble ? "sumar" : "poner"); };
  const aQuienes = elegidos.length ? elegidos : equipo.map((x) => x.id);
  const conFoto = (hacer: () => void) => { recordar(equipo.map((y) => y.id)); hacer(); setPanel(""); setAviso(""); };
  const plantillas = e.plantillas.filter((p) => p.area === (area ?? "*")), notas = revisar(e, area, lunes), faltan = huecos(e, area, lunes).reduce((t, h) => t + h.falta, 0);
  const cols = compacto ? "grid-cols-[5.25rem_repeat(7,minmax(0,1fr))]" : "grid-cols-[13rem_repeat(7,minmax(0,1fr))_5rem]";

  const fila = (x: Empleado, ajeno = false) => {
    const dias = semanaEnCurso(e, x.id, lunes), total = dias.reduce((t, d) => t + minutosTurno(d), 0), marcado = elegidos.includes(x.id);
    return (
      <div role="row" className={`grid ${cols} items-stretch gap-1 border-t border-white/[0.07] py-1 ${marcado ? "bg-white/[0.05]" : ""}`}>
        <div role="rowheader" className="flex min-w-0 items-center">
          {ajeno ? <span className="min-w-0 px-1 text-xs"><span className="block truncate font-medium">{x.nombre}</span><span className="block truncate text-neutral-400">De {areaDe(e, x.area)}</span></span> : (
            <label className={`flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-2 ${compacto ? "text-xs" : "px-2 text-sm"}`}>
              <input type="checkbox" checked={marcado} disabled={pasada} onChange={() => setElegidos(marcado ? elegidos.filter((y) => y !== x.id) : [...elegidos, x.id])} aria-label={`Elegir a ${x.nombre}`} className="size-4 shrink-0 accent-emerald-400" />
              <span className="min-w-0"><span className="block truncate font-medium">{compacto ? x.nombre.split(" ")[0] : x.nombre}</span><span className={`block truncate text-xs ${compacto && total > TOPE_SEMANAL ? "text-amber-300" : "text-neutral-400"}`}>{compacto ? duracion(total) : x.puesto}</span></span>
            </label>
          )}
        </div>
        {dias.map((d, i) => {
          const tramos = tramosDe(d), cerrado = fechas[i] < hoy || ajeno;
          const texto = tramos.length ? tramos.map((b) => `${hora(b.ini)} a ${hora(b.fin)}${(b.area ?? x.area) !== x.area ? ` en ${areaDe(e, b.area)}` : ""}`).join(" y ") : "descansa";
          return (
            <button key={i} type="button" role="gridcell" disabled={cerrado} aria-label={`${x.nombre}, ${diaCorto(fechas[i])} ${numDia(fechas[i])}: ${texto}`} title={texto}
              onPointerDown={(ev) => { if (ev.pointerType === "mouse" && ev.button === 0) { ev.preventDefault(); porMouse.current = true; empezar(x.id, i); } }}
              onPointerEnter={(ev) => { if (ev.pointerType === "mouse" && trazo.current && ev.buttons === 1) aplicar([[x.id, i]], trazo.current.modo); }}
              onClick={() => { if (porMouse.current) { porMouse.current = false; return; } empezar(x.id, i); trazo.current = null; }}
              className={`flex min-h-11 min-w-0 flex-col items-stretch justify-center gap-0.5 rounded-md p-0.5 select-none ${fechas[i] === hoy ? "bg-emerald-400/10" : "bg-white/[0.03]"} ${cerrado ? "opacity-60" : "cursor-pointer hover:bg-white/10"}`}>
              {tramos.map((b) => {
                const otra = (b.area ?? x.area) !== (area ?? b.area ?? x.area);
                return <span key={b.ini} className={`rounded px-0.5 text-center leading-5 font-semibold whitespace-nowrap ${compacto ? "text-[11px] tracking-tight" : "text-sm"} ${otra ? "border border-dashed border-white/40 text-neutral-300" : tonoDe(b)}`}>{corto(b)}</span>;
              })}
            </button>
          );
        })}
        {!compacto && <p className={`flex items-center justify-end pr-3 text-sm ${total > TOPE_SEMANAL ? "text-amber-300" : "text-neutral-400"}`}>{!ajeno && duracion(total)}</p>}
      </div>
    );
  };

  return (
    <div ref={caja} className="flex flex-col gap-4">
      {!pasada && <p className="-mb-2 text-sm text-neutral-400">Elige un turno y {celular ? "toca los días" : "toca o arrastra sobre los días"}. Tócalo otra vez para quitarlo.</p>}
      {!pasada && (
        <div className={`sticky z-10 flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-[#111] p-3 ${celular ? "top-0" : "top-16 md:top-0"}`}>
          <div className={`flex gap-2 ${compacto ? "-mx-3 -my-1 overflow-x-auto px-4 py-1.5 [scrollbar-width:none]" : "flex-wrap"}`}>
            {e.turnos.map((t) => <button key={t.id} type="button" aria-pressed={pincel === t.id} aria-label={`Turno de ${hora(t.ini)} a ${hora(t.fin)}`} onClick={() => setPincel(t.id)} className={`min-h-11 shrink-0 cursor-pointer rounded-lg px-4 text-sm font-semibold ${tonoDe(t)} ${pincel === t.id ? ELEGIDO : ""}`}>{corto(t)}</button>)}
            <button type="button" aria-pressed={pincel === "borrar"} onClick={() => setPincel("borrar")} className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-3 text-sm ${pincel === "borrar" ? ELEGIDO : ""}`}><Eraser size={16} aria-hidden /> Descanso</button>
            <button type="button" onClick={() => setPanel(panel === "turno" ? "" : "turno")} aria-label="Crear otro turno" className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-dashed border-white/30"><Plus size={18} aria-hidden /></button>
          </div>
          {panel === "turno" && <NuevoTurno alCrear={(id) => { setPincel(id); setPanel(""); }} />}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={doble} onChange={() => setDoble(!doble)} className="size-5 accent-emerald-400" /> Agregar como doble</label>
            <button type="button" disabled={!fotos.length} onClick={() => { restaurar(lunes, fotos.at(-1)!); setFotos(fotos.slice(0, -1)); setAviso(""); }} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm disabled:cursor-default disabled:opacity-40"><Undo2 size={16} aria-hidden /> Deshacer</button>
            {!compacto && !elegidos.length && <span aria-hidden className="ml-auto flex gap-4 text-xs text-neutral-400">{MOMENTOS.map((m) => <span key={m.nombre} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${m.tono}`} />{m.nombre}</span>)}</span>}
            {elegidos.length > 0 && (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-emerald-300">{elegidos.length} {elegidos.length === 1 ? "elegida" : "elegidas"}:</span>
                <button type="button" onClick={() => enBloque(elegidos, [0, 1, 2, 3, 4])} className={BOTON}>Lun a vie</button>
                <button type="button" onClick={() => enBloque(elegidos, [0, 1, 2, 3, 4, 5, 6])} className={BOTON}>Toda la semana</button>
                <button type="button" onClick={() => setElegidos([])} className="min-h-11 cursor-pointer px-2 text-neutral-400">Soltar</button>
              </span>
            )}
          </div>
          {aviso && <p role="alert" className="text-sm text-amber-300">{aviso}</p>}
        </div>
      )}
      {pasada && <p className="text-sm text-neutral-400">Semana pasada: solo se puede consultar.</p>}

      <div role="grid" aria-label="Horario de la semana" className={`rounded-2xl border border-white/10 bg-white/[0.02] ${compacto ? "-mx-2 px-1.5 pb-1" : "px-2 pb-2"}`}>
        <div role="row" className={`grid ${cols} gap-1 py-1`}>
          <label className={`flex min-h-11 items-center gap-2 text-xs text-neutral-400 ${compacto ? "" : "px-2"}`}><input type="checkbox" disabled={pasada} checked={equipo.length > 0 && elegidos.length === equipo.length} onChange={() => setElegidos(elegidos.length === equipo.length ? [] : equipo.map((x) => x.id))} className="size-4 accent-emerald-400" /> Todos</label>
          {fechas.map((f, i) => (
            <button key={f} type="button" disabled={f < hoy} onClick={() => enBloque(aQuienes, [i])} title={`Poner el turno a ${elegidos.length ? "los elegidos" : "todos"} este día`} className={`min-h-11 cursor-pointer rounded-md text-center text-xs leading-4 hover:bg-white/10 disabled:cursor-default disabled:hover:bg-transparent ${f === hoy ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>{diaCorto(f)}<span className="block text-sm text-neutral-200">{numDia(f)}</span></button>
          ))}
          {!compacto && <span className="flex items-center justify-end pr-3 text-xs text-neutral-400">Horas</span>}
        </div>
        {equipo.map((x) => <div key={x.id}>{fila(x)}</div>)}
        {prestados.map((x) => <div key={x.id}>{fila(x, true)}</div>)}
        {equipo.length === 0 && <p className="p-6 text-center text-sm text-neutral-400">Esta área no tiene gente. Asígnala desde la ficha de cada empleado.</p>}
      </div>

      <Cobertura e={e} area={area} lunes={lunes} compacto={compacto} editando={panel === "gente"} editar={() => setPanel(panel === "gente" ? "" : "gente")} pasada={pasada} cols={cols} />

      {!pasada && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => conFoto(() => copiarSemana(area, lunes))} className={BOTON}>Copiar semana anterior</button>
          <button type="button" onClick={() => setPanel(panel === "plantilla" ? "" : "plantilla")} className={BOTON}>Semanas guardadas</button>
          {area && <button type="button" onClick={() => setPanel(panel === "prestamo" ? "" : "prestamo")} className={BOTON}>Pedir gente prestada</button>}
        </div>
      )}
      {panel === "plantilla" && <Plantillas lista={plantillas} usar={(id) => conFoto(() => usarPlantilla(id, lunes))} guardar={(n) => { guardarPlantilla(area, lunes, n); setPanel(""); setAviso(""); }} />}
      {panel === "prestamo" && area && <Prestar e={e} area={area} lunes={lunes} listo={() => setPanel("")} />}

      {notas.length > 0 && (
        <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-sm" open={!compacto && notas.length < 6}>
          <summary className="cursor-pointer font-semibold">{notas.length} {notas.length === 1 ? "cosa" : "cosas"} por revisar</summary>
          <ul className="mt-2 flex flex-col gap-1">{notas.map((n, i) => <li key={i}><strong className="font-semibold">{n.nombre}</strong> {n.texto}</li>)}</ul>
        </details>
      )}

      {!pasada && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={estado === "publicado" || (estado === "revision" && quien === "encargado")} onClick={() => { publicarArea(area, lunes, quien); setFotos([]); }} className={VERDE}>
            {estado === "publicado" ? "Todo publicado" : estado === "revision" ? (quien === "rh" ? "Aprobar y publicar" : "Enviado a RH") : quien === "encargado" && e.vistoBueno ? "Enviar a RH" : "Publicar horario"}
          </button>
          <p className="text-sm text-neutral-400">{estado === "publicado" ? "El equipo ya lo ve en su celular." : estado === "revision" ? "RH lo está revisando." : faltan ? `Faltan ${faltan} lugares por cubrir. Puedes publicar así.` : "Nadie lo ve hasta que lo publiques."}</p>
        </div>
      )}
    </div>
  );
}

function Cobertura({ e, area, lunes, compacto, editando, editar, pasada, cols }: { e: Estado; area: string | null; lunes: string; compacto?: boolean; editando: boolean; editar: () => void; pasada: boolean; cols: string }) {
  const filas = editando ? e.turnos.map((t) => cobertura(e, area, lunes).find((f) => f.t.id === t.id) ?? { t, dias: Array(7).fill({ hay: 0, pide: 0 }) as { hay: number; pide: number }[] }) : cobertura(e, area, lunes);
  const fechas = semanaDe(lunes);
  return (
    <section className={`rounded-2xl border border-white/10 bg-white/[0.02] ${compacto ? "-mx-2 px-1.5 pb-2" : "px-2 pb-2"}`}>
      <div className="flex min-h-12 items-center justify-between gap-3 px-2"><h3 className="font-semibold">Gente por turno</h3>{!pasada && <button type="button" onClick={editar} className="min-h-11 cursor-pointer text-sm text-emerald-400">{editando ? "Listo" : "Cuánta hace falta"}</button>}</div>
      {editando && <p className="px-2 pb-2 text-sm text-neutral-400">Escribe cuántas personas necesitas en cada turno. Se usa todas las semanas.</p>}
      {filas.map(({ t, dias }) => (
        <div key={t.id} className={`grid ${cols} items-center gap-1 border-t border-white/[0.07] py-1`}>
          <p className={compacto ? "text-xs font-medium" : "px-2 text-sm font-medium"}>{compacto ? corto(t) : `${hora(t.ini)} a ${hora(t.fin)}`}</p>
          {dias.map((d, i) => editando
            ? <input key={i} type="number" inputMode="numeric" min={0} max={99} value={d.pide} aria-label={`Gente necesaria ${diaCorto(fechas[i])}, ${corto(t)}`} onChange={(ev) => pedirGente(area, t.id, i, Number(ev.target.value) || 0)} className="min-h-11 w-full min-w-0 rounded-md border border-white/20 bg-[#111] text-center text-base [appearance:textfield]" />
            : <p key={i} title={d.pide ? `Hay ${d.hay} de ${d.pide}` : `Hay ${d.hay}`} className={`rounded-md py-1.5 text-center text-sm tabular-nums ${d.pide > d.hay ? "bg-red-400/15 font-semibold text-red-300" : d.pide ? "text-neutral-200" : "text-neutral-500"}`}>{d.hay || d.pide ? d.hay : ""}{d.pide > 0 && <span className="opacity-70">/{d.pide}</span>}</p>)}
        </div>
      ))}
      {filas.length === 0 && <p className="px-2 pb-3 text-sm text-neutral-400">Aquí verás cuánta gente hay en cada turno.</p>}
    </section>
  );
}

function NuevoTurno({ alCrear }: { alCrear: (id: string) => void }) {
  const [ini, setIni] = useState(""), [fin, setFin] = useState("");
  const a = ini ? deCampo(ini) : 0, b = fin ? deCampo(fin) : 0, f = b < a ? b + DIA : b, listo = !!ini && !!fin && a !== b;
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); if (listo) { crearTurno(a, f); alCrear(`${a}-${f}`); } }} className="flex flex-wrap items-end gap-3 rounded-xl border border-white/15 p-3">
      <label className="flex flex-col gap-1 text-sm text-neutral-300">Entrada<input type="time" value={ini} onChange={(ev) => setIni(ev.target.value)} className={CAMPO} /></label>
      <label className="flex flex-col gap-1 text-sm text-neutral-300">Salida<input type="time" value={fin} onChange={(ev) => setFin(ev.target.value)} className={CAMPO} /></label>
      <button type="submit" disabled={!listo} className={VERDE}>Crear turno</button>
      {listo && f > DIA && <p className="w-full text-sm text-indigo-300">Nocturno: termina al día siguiente.</p>}
    </form>
  );
}

function Plantillas({ lista, usar, guardar }: { lista: Estado["plantillas"]; usar: (id: number) => void; guardar: (nombre: string) => void }) {
  const [nombre, setNombre] = useState("");
  return (
    <section className="rounded-2xl border border-white/15 p-4">
      <h3 className="font-semibold">Semanas guardadas</h3>
      {lista.length ? <ul className="mt-2 flex flex-wrap gap-2">{lista.map((p) => <li key={p.id}><button type="button" onClick={() => usar(p.id)} className={BOTON}>Usar {p.nombre}</button></li>)}</ul> : <p className="mt-1 text-sm text-neutral-400">Guarda una semana que te funcione y úsala cuando quieras.</p>}
      <form onSubmit={(ev) => { ev.preventDefault(); if (nombre.trim()) guardar(nombre.trim()); }} className="mt-3 flex flex-wrap gap-2">
        <input aria-label="Nombre de la semana" maxLength={30} value={nombre} onChange={(ev) => setNombre(ev.target.value)} placeholder="Ej. Temporada alta" className={`${CAMPO} min-w-44 flex-1 sm:max-w-xs`} />
        <button type="submit" disabled={!nombre.trim()} className={VERDE}>Guardar esta semana</button>
      </form>
    </section>
  );
}

function Prestar({ e, area, lunes, listo }: { e: Estado; area: string; lunes: string; listo: () => void }) {
  const fechas = semanaDe(lunes).filter((f) => f >= fechaDe(e.ahora));
  const [fecha, setFecha] = useState(fechas[0]), [turno, setTurno] = useState(e.turnos[0].id);
  const t: TurnoGuardado = e.turnos.find((x) => x.id === turno)!, otros = equipoDe(e, null).filter((x) => x.area !== area).map((x) => ({ x, donde: ocupado(e, x.id, fecha, t), pedido: e.prestamos.some((p) => p.emp === x.id && p.fecha === fecha && p.turno === turno && p.estado === "pendiente") })).sort((a, b) => Number(!!a.donde) - Number(!!b.donde));
  return (
    <section className="rounded-2xl border border-white/15 p-4">
      <h3 className="font-semibold">Pedir gente prestada</h3>
      <p className="mt-1 text-sm text-neutral-400">El encargado de su área decide si te la presta.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-sm text-neutral-300">Día<select value={fecha} onChange={(ev) => setFecha(ev.target.value)} className={CAMPO}>{fechas.map((f) => <option key={f} value={f}>{diaCorto(f)} {numDia(f)}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-sm text-neutral-300">Turno<select value={turno} onChange={(ev) => setTurno(ev.target.value)} className={CAMPO}>{e.turnos.map((x) => <option key={x.id} value={x.id}>{corto(x)}</option>)}</select></label>
      </div>
      <ul className="mt-3 max-h-72 divide-y divide-white/10 overflow-y-auto">
        {otros.map(({ x, donde, pedido }) => (
          <li key={x.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="min-w-0"><span className="block font-medium">{x.nombre}</span><span className="block text-neutral-400">{areaDe(e, x.area)}, {x.puesto}</span></span>
            {donde ? <span className="shrink-0 text-right text-neutral-400">Ocupado<span className="block">{donde}</span></span> : pedido ? <span className="shrink-0 text-amber-300">Ya lo pediste</span> : <button type="button" onClick={() => pedirPrestamo(x.id, area, fecha, turno)} className={BOTON}>Pedir</button>}
          </li>
        ))}
      </ul>
      <button type="button" onClick={listo} className="mt-2 min-h-11 cursor-pointer text-sm text-neutral-300">Cerrar</button>
    </section>
  );
}
