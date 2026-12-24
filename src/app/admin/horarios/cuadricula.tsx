"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Eraser, Plus, Undo2 } from "lucide-react";
import { TOPE_SEMANAL, areaDe, editarEmpleado, empleadoDe, minutosTurno, tramosDe, type Empleado, type Estado, type TurnoGuardado } from "@/lib/prototipo/tienda";
import { asignar, cobertura, copiarSemana, corto, crearTurno, equipoDe, estadoArea, fotoDe, guardarPlantilla, huecos, llenarTurno, ocupado, pedirGente, pedirPrestamo, prestadosA, publicarArea, rellenar, restaurar, revisar, semanaEnCurso, usarPlantilla, type CambioPlazas, type Celda, type Foto, type Quien } from "@/lib/prototipo/horarios";
import { diaCorto, duracion, fechaDe, fechaLarga, hora, numDia, plano, semanaDe, sumaDias } from "@/lib/prototipo/tiempo";
import { EditorTurno, OtroHorario, type Cambio } from "./editor-turno";
import { EditorPlaza, VistaTurnos, type Plaza } from "./turnos";
import { BOTON, CAMPO, TURNO, TURNO_ELEGIDO, VERDE } from "./estilos";

type Modo = "turnos" | "persona" | "turno";
let ultimoModo: Modo = "turnos"; // se conserva al cambiar de área o de semana
const PINCEL = "min-h-11 shrink-0 cursor-pointer rounded-lg border px-3 text-sm whitespace-nowrap";

/**
 * La semana de un área (o de toda la empresa, con `area` en null). Hay dos formas de llenarla:
 * persona por persona (se toca un día y se abre una ventana) o eligiendo un turno y rellenando con él. Con poco ancho se ve un día a la vez, con opción de ver la semana.
 */
export function Cuadricula({ e, area, lunes, quien, compacto: celular }: { e: Estado; area: string | null; lunes: string; quien: Quien; compacto?: boolean }) {
  const caja = useRef<HTMLDivElement>(null), [angosto, setAngosto] = useState(false), compacto = celular || angosto;
  useEffect(() => {
    const o = new ResizeObserver(([x]) => setAngosto(x.contentRect.width < 760));
    if (caja.current) o.observe(caja.current);
    return () => o.disconnect();
  }, []);
  const equipo = equipoDe(e, area), prestados = prestadosA(e, area, lunes), fechas = semanaDe(lunes), hoy = fechaDe(e.ahora), pasada = fechas[6] < hoy;
  const [vista, setVista] = useState<"dia" | "semana">("dia"), [dia, setDia] = useState(() => Math.max(0, fechas.indexOf(hoy)));
  const [editar, setEditar] = useState<{ emp: string; dia: number | null } | null>(null);
  const [fotos, setFotos] = useState<{ dias: Foto; gente: Estado["cobertura"] }[]>([]), [aviso, setAviso] = useState<{ texto: string; alerta?: boolean } | null>(null), [panel, setPanel] = useState<"" | "plantilla" | "prestamo" | "gente">("");
  // Rellenar: un turno elegido (null es descanso) que se pone con cada toque o arrastrando.
  const [modo, setModo] = useState<Modo>(ultimoModo), [pincel, setPincel] = useState<{ ini: number; fin: number } | null>(() => e.turnos[0]), [doble, setDoble] = useState(false), [creando, setCreando] = useState(false);
  const [buscar, setBuscar] = useState(""), [puesto, setPuesto] = useState(""), [soloSin, setSoloSin] = useState(false), [movidos, setMovidos] = useState<string[]>([]);
  const barra = useRef<HTMLElement>(null), [alto, setAlto] = useState(0); // la fila de días se queda debajo de la barra de turnos
  const porDia = compacto && (vista === "dia" || modo === "turnos"), [plaza, setPlaza] = useState<Plaza | null>(null);
  const llenando = modo === "turno" && !pasada, trazo = useRef<"poner" | "sumar" | "quitar" | null>(null), porMouse = useRef(false);
  useEffect(() => {
    const soltar = () => { trazo.current = null; };
    window.addEventListener("pointerup", soltar);
    return () => window.removeEventListener("pointerup", soltar);
  }, []);
  useEffect(() => {
    if (!llenando || !barra.current) { setAlto(0); return; }
    const o = new ResizeObserver(([x]) => setAlto(x.borderBoxSize[0].blockSize));
    o.observe(barra.current);
    return () => o.disconnect();
  }, [llenando]);
  const esPincel = (b: { ini: number; fin: number }) => llenando && !!pincel && b.ini === pincel.ini && b.fin === pincel.fin;
  const tiene = (x: Empleado, i: number) => tramosDe(semanaEnCurso(e, x.id, lunes)[i]).some((b) => (b.area ?? x.area) === x.area && esPincel(b));
  const estado = estadoArea(e, area, lunes), vacia = !pasada && equipo.length > 0 && equipo.every((x) => !semanaEnCurso(e, x.id, lunes).some(Boolean));
  const porAcomodar = equipo.filter((x) => !semanaEnCurso(e, x.id, lunes).some(Boolean));
  const hayPrevia = equipo.some((x) => semanaEnCurso(e, x.id, sumaDias(lunes, -7)).some(Boolean));
  const recordar = () => setFotos((f) => [...f.slice(-19), { dias: fotoDe(e, equipo.map((x) => x.id), lunes), gente: e.cobertura }]);
  const conFoto = (texto: string, hacer: () => void) => { recordar(); hacer(); setPanel(""); setAviso({ texto }); };

  function aplicar(celdas: Celda[], como: "poner" | "sumar" | "quitar") {
    const choques = rellenar(lunes, celdas, pincel, como);
    setAviso(choques ? { texto: `${choques === 1 ? "Un día no se llenó" : `${choques} días no se llenaron`}: ya trabaja a esa hora.`, alerta: true } : null);
  }
  /** Si ya tiene ese turno, el toque lo quita. */
  function empezar(x: Empleado, dias: number[]) {
    const como = pincel && dias.every((i) => tiene(x, i)) ? "quitar" : doble && pincel ? "sumar" : "poner";
    recordar();
    trazo.current = como;
    aplicar(dias.map((i) => [x.id, i]), como);
  }
  const deshacer = () => { restaurar(lunes, fotos.at(-1)!.dias, fotos.at(-1)!.gente); setFotos(fotos.slice(0, -1)); setAviso(null); };
  // Con mucha gente: buscar, filtrar y agrupar (por área, o por puesto dentro de un área).
  const grande = equipo.length > 15, puestos = grande ? [...new Set(equipo.map((x) => x.puesto))].sort() : [];
  const sinTurno = grande ? equipo.filter((x) => !semanaEnCurso(e, x.id, lunes).some(Boolean)).length : 0;
  const visibles = equipo.filter((x) => (!puesto || x.puesto === puesto) && (!soloSin || !semanaEnCurso(e, x.id, lunes).some(Boolean)) && plano(`${x.nombre} ${x.puesto}`).includes(plano(buscar.trim())));
  const filtrando = !!buscar.trim() || !!puesto || soloSin, grupoDe = (x: Empleado) => (area ? x.puesto : areaDe(e, x.area));
  const grupos = grande ? [...new Set(visibles.map(grupoDe))].map((nombre) => ({ nombre, gente: visibles.filter((x) => grupoDe(x) === nombre) })) : [];
  const abierto = (g: string) => (filtrando && visibles.length <= 40) || (equipo.length <= 40 ? !movidos.includes(g) : movidos.includes(g));
  const mover = (g: string) => setMovidos(movidos.includes(g) ? movidos.filter((y) => y !== g) : [...movidos, g]);
  const libresEn = (gente: Empleado[], i: number) => gente.filter((x) => !semanaEnCurso(e, x.id, lunes)[i]);
  /** Pone el turno a todo el grupo ese día, sin tocar a quien ya tiene uno. */
  function llenarGrupo(g: { nombre: string; gente: Empleado[] }, i: number) {
    const quienes = libresEn(g.gente, i);
    if (!quienes.length || !pincel) return;
    recordar();
    rellenar(lunes, quienes.map((x) => [x.id, i]), pincel, "poner");
    setAviso({ texto: `${corto(pincel)} a ${quienes.length} de ${g.nombre} el ${diaCorto(fechas[i]).toLowerCase()} ${numDia(fechas[i])}.` });
  }
  const libres = [0, 1, 2, 3, 4, 5, 6].filter((i) => fechas[i] >= hoy), entreSemana = libres.filter((i) => i < 5);

  function guardarPlaza(c: CambioPlazas) {
    recordar();
    const ocupados = llenarTurno(lunes, area, c);
    setAviso({ texto: `${corto(c.turno)} ${c.dias.length > 1 ? `en ${c.dias.length} días` : `el ${diaCorto(fechas[c.dia]).toLowerCase()} ${numDia(fechas[c.dia])}`}: ${c.poner.length === 1 ? "1 persona" : `${c.poner.length} personas`}.${ocupados ? ` ${ocupados === 1 ? "Un lugar quedó" : `${ocupados} lugares quedaron`} sin llenar porque ya tenían otro turno.` : ""}`, alerta: ocupados > 0 });
    setPlaza(null);
  }
  function guardar(c: Cambio) {
    recordar();
    const x = empleadoDe(e, c.emps[0]), puesto = c.fijo ? c.bloques.find((b) => b.funcion?.trim())?.funcion?.trim() : undefined;
    if (puesto) editarEmpleado({ ...x, puesto });
    const choques = asignar(lunes, c.emps, c.dias, c.bloques), cuando = c.dias.length === 1 ? `el ${diaCorto(fechas[c.dias[0]]).toLowerCase()} ${numDia(fechas[c.dias[0]])}` : `en ${c.dias.length} días`;
    setAviso(choques ? { texto: `${choques === 1 ? "Un día no se cambió" : `${choques} días no se cambiaron`}: a esa hora ya apoya en otra área.`, alerta: true }
      : { texto: `${c.emps.length > 1 ? `${c.emps.length} personas` : x.nombre}: ${c.bloques.length ? c.bloques.map(corto).join(" y ") : "descanso"} ${cuando}.${puesto ? ` Su puesto ahora es ${puesto}.` : ""}` });
    setEditar(null);
  }
  const delPincel = pincel ? cobertura(e, area, lunes).find((f) => f.t.ini === pincel.ini && f.t.fin === pincel.fin)?.dias : undefined;
  const plantillas = e.plantillas.filter((p) => p.area === (area ?? "*")), notas = revisar(e, area, lunes), pendientes = huecos(e, area, lunes), faltan = pendientes.reduce((t, h) => t + h.falta, 0);
  const cols = compacto ? "grid-cols-[4.5rem_repeat(7,minmax(0,1fr))]" : "grid-cols-[13rem_repeat(7,minmax(0,1fr))_5rem]";
  const describir = (x: Empleado, i: number) => {
    const t = tramosDe(semanaEnCurso(e, x.id, lunes)[i]);
    return t.length ? t.map((b) => `${hora(b.ini)} a ${hora(b.fin)}${b.funcion ? ` como ${b.funcion}` : ""}${(b.area ?? x.area) !== x.area ? ` en ${areaDe(e, b.area)}` : ""}`).join(" y ") : "descansa";
  };

  const fila = (x: Empleado, ajeno = false) => {
    const dias = semanaEnCurso(e, x.id, lunes), total = dias.reduce((t, d) => t + minutosTurno(d), 0);
    return (
      <div key={x.id} role="row" className={`grid ${cols} items-stretch gap-1 border-t border-white/[0.07] py-1`}>
        <div role="rowheader" className="min-w-0">
          <button type="button" disabled={pasada || ajeno} onClick={() => { if (llenando) { empezar(x, entreSemana.length ? entreSemana : libres); trazo.current = null; } else setEditar({ emp: x.id, dia: null }); }} title={ajeno ? undefined : `Llenar varios días de ${x.nombre}`} className={`flex min-h-11 w-full min-w-0 flex-col justify-center rounded-md text-left ${compacto ? "px-1 text-xs" : "px-2 text-sm"} ${pasada || ajeno ? "" : "cursor-pointer hover:bg-white/10"}`}>
            <span className="w-full truncate font-medium">{compacto ? x.nombre.split(" ")[0] : x.nombre}</span>
            <span className={`w-full truncate text-xs ${compacto && total > TOPE_SEMANAL ? "font-semibold text-neutral-100" : "text-neutral-400"}`}>{ajeno ? `De ${areaDe(e, x.area)}` : compacto ? duracion(total) : x.puesto}</span>
          </button>
        </div>
        {dias.map((d, i) => {
          const tramos = tramosDe(d), cerrado = fechas[i] < hoy || ajeno;
          return (
            <button key={i} type="button" role="gridcell" disabled={cerrado} aria-label={`${x.nombre}, ${diaCorto(fechas[i])} ${numDia(fechas[i])}: ${describir(x, i)}`} title={describir(x, i)}
              onPointerDown={(ev) => { if (llenando && ev.pointerType === "mouse" && ev.button === 0) { ev.preventDefault(); porMouse.current = true; empezar(x, [i]); } }}
              onPointerEnter={(ev) => { if (llenando && ev.pointerType === "mouse" && trazo.current && ev.buttons === 1) aplicar([[x.id, i]], trazo.current); }}
              onClick={() => { if (!llenando) { setEditar({ emp: x.id, dia: i }); return; } if (porMouse.current) { porMouse.current = false; return; } empezar(x, [i]); trazo.current = null; }}
              className={`group flex select-none min-h-11 min-w-0 flex-col items-stretch justify-center gap-0.5 rounded-md p-0.5 ${fechas[i] === hoy ? "bg-emerald-400/10" : "bg-white/[0.03]"} ${cerrado ? "opacity-60" : "cursor-pointer hover:bg-white/10"}`}>
              {tramos.map((b) => {
                const otra = (b.area ?? x.area) !== (area ?? b.area ?? x.area);
                return <span key={b.ini} className={`min-w-0 rounded px-0.5 text-center leading-5 font-semibold ${compacto ? "text-[11px] tracking-tight" : "text-sm"} ${otra ? "border border-dashed border-white/40 text-neutral-300" : esPincel(b) ? TURNO_ELEGIDO : TURNO}`}>{corto(b)}{b.funcion && <span className={`block truncate font-normal ${compacto ? "text-[10px] leading-3.5" : "pb-0.5 text-xs leading-4"}`}>{b.funcion}</span>}</span>;
              })}
              {!tramos.length && !cerrado && <Plus size={14} aria-hidden className="self-center text-neutral-600 group-hover:text-neutral-200" />}
            </button>
          );
        })}
        {!compacto && <p className={`flex items-center justify-end pr-3 text-sm ${total > TOPE_SEMANAL ? "font-semibold text-neutral-100" : "text-neutral-400"}`}>{!ajeno && duracion(total)}</p>}
      </div>
    );
  };

  const renglon = (x: Empleado, ajeno = false) => {
    const semana = semanaEnCurso(e, x.id, lunes), tramos = tramosDe(semana[dia]), cerrado = fechas[dia] < hoy || ajeno;
    return (
      <li key={x.id} className="border-t border-white/[0.07] first:border-t-0">
        <button type="button" disabled={cerrado} onClick={() => { if (llenando) { empezar(x, [dia]); trazo.current = null; } else setEditar({ emp: x.id, dia }); }} aria-pressed={llenando && !ajeno ? tiene(x, dia) : undefined} aria-label={`${x.nombre}, ${diaCorto(fechas[dia])} ${numDia(fechas[dia])}: ${describir(x, dia)}`} className={`flex min-h-16 w-full items-center justify-between gap-3 px-4 py-2 text-left ${cerrado ? "opacity-60" : "cursor-pointer hover:bg-white/5"}`}>
          {llenando && pincel && !ajeno && <span aria-hidden className={`flex size-6 shrink-0 items-center justify-center rounded-md border ${tiene(x, dia) ? "border-emerald-400 bg-emerald-400 text-neutral-950" : "border-white/30"}`}>{tiene(x, dia) && <Check size={16} />}</span>}
          <span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.nombre}</span><span className="block truncate text-sm text-neutral-400">{ajeno ? `De ${areaDe(e, x.area)}` : x.puesto}</span></span>
          <span className="flex shrink-0 flex-col items-end gap-1">
            {tramos.map((b) => <span key={b.ini} className={`rounded-lg px-2.5 py-1 text-sm ${(b.area ?? x.area) !== (area ?? b.area ?? x.area) ? "border border-dashed border-white/40 text-neutral-300" : esPincel(b) ? TURNO_ELEGIDO : TURNO}`}>{hora(b.ini)} a {hora(b.fin)}{b.funcion && <span className="block text-xs opacity-80">{b.funcion}</span>}</span>)}
            {!tramos.length && (semana.some(Boolean) || cerrado || llenando ? <span className="text-sm text-neutral-400">{semana.some(Boolean) || cerrado ? "Descansa" : "Sin turno"}</span> : <span className="flex items-center gap-1.5 text-sm text-emerald-400"><Plus size={16} aria-hidden /> Poner turno</span>)}
          </span>
        </button>
      </li>
    );
  };

  const cabezaGrupo = (g: { nombre: string; gente: Empleado[] }) => (
    <button type="button" aria-expanded={abierto(g.nombre)} onClick={() => mover(g.nombre)} className={`flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md text-left hover:bg-white/10 ${compacto && !porDia ? "px-0.5 text-xs" : "px-2 text-sm"}`}>
      <ChevronDown size={16} aria-hidden className={`shrink-0 text-neutral-400 ${abierto(g.nombre) ? "" : "-rotate-90"}`} />
      <span className="min-w-0"><span className="block truncate font-semibold">{g.nombre}</span><span className="block text-xs text-neutral-400">{g.gente.length}{compacto && !porDia ? "" : g.gente.length === 1 ? " persona" : " personas"}</span></span>
    </button>
  );
  const filaGrupo = (g: { nombre: string; gente: Empleado[] }) => (
    <div key={g.nombre}>
      <div role="row" className={`grid ${cols} items-stretch gap-1 border-t border-white/[0.12] bg-white/[0.04] py-1`}>
        <div role="rowheader" className="min-w-0">{cabezaGrupo(g)}</div>
        {fechas.map((f, i) => {
          const n = g.gente.filter((x) => (llenando && pincel ? tiene(x, i) : semanaEnCurso(e, x.id, lunes)[i])).length, faltan = libresEn(g.gente, i).length, puede = llenando && !!pincel && f >= hoy && faltan > 0;
          return puede
            ? <button key={f} type="button" onClick={() => llenarGrupo(g, i)} title={`Poner este turno a los ${faltan} que no tienen el ${diaCorto(f).toLowerCase()} ${numDia(f)}`} aria-label={`${g.nombre}, ${diaCorto(f)} ${numDia(f)}: poner a ${faltan} sin turno`} className="flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-white/20 text-sm hover:bg-white/10"><span className={n ? "font-semibold text-emerald-200" : "text-neutral-500"}>{n}</span><span className="text-[11px] leading-3 text-neutral-400">+{faltan}</span></button>
            : <p key={f} title={`${n} ${n === 1 ? "persona" : "personas"}`} className={`flex items-center justify-center text-sm ${n ? "text-neutral-200" : "text-neutral-600"} ${f < hoy ? "opacity-60" : ""}`}>{n}</p>;
        })}
        {!compacto && <span />}
      </div>
      {abierto(g.nombre) && g.gente.map((x) => fila(x))}
    </div>
  );
  const renglonGrupo = (g: { nombre: string; gente: Empleado[] }) => {
    const n = g.gente.filter((x) => (llenando && pincel ? tiene(x, dia) : semanaEnCurso(e, x.id, lunes)[dia])).length, faltan = libresEn(g.gente, dia).length;
    return (
      <li key={g.nombre} className="border-t border-white/[0.12] first:border-t-0">
        <div className="flex items-center gap-2 bg-white/[0.04] py-1 pr-3 pl-1">
          <div className="min-w-0 flex-1">{cabezaGrupo(g)}</div>
          {llenando && pincel && faltan > 0 && fechas[dia] >= hoy ? <button type="button" onClick={() => llenarGrupo(g, dia)} className="min-h-11 shrink-0 cursor-pointer px-1 text-sm text-emerald-400">Poner a {faltan} sin turno</button> : <span className="shrink-0 text-sm text-neutral-400">{n} {llenando && pincel ? "con este turno" : n === 1 ? "trabaja" : "trabajan"}</span>}
        </div>
        {abierto(g.nombre) && <ul>{g.gente.map((x) => renglon(x))}</ul>}
      </li>
    );
  };

  return (
    <div ref={caja} className="flex flex-col gap-4">
      {vacia && (
        <section className="rounded-2xl border border-white/15 bg-white/[0.04] p-5">
          <h3 className="text-lg font-semibold">Esta semana está vacía</h3>
          <p className="mt-1 text-sm text-neutral-300">{hayPrevia ? "Copia la anterior y cambia solo lo necesario, o llénala desde cero aquí abajo." : "Llénala aquí abajo."}</p>
          {(hayPrevia || plantillas.length > 0) && <div className="mt-3 flex flex-wrap gap-2">
            {hayPrevia && <button type="button" onClick={() => conFoto("Se copió la semana anterior.", () => copiarSemana(area, lunes))} className={VERDE}>Copiar semana anterior</button>}
            {plantillas.map((p) => <button key={p.id} type="button" onClick={() => conFoto(`Se usó ${p.nombre}.`, () => usarPlantilla(p.id, lunes))} className={BOTON}>Usar {p.nombre}</button>)}
          </div>}
        </section>
      )}
      {!pasada && !vacia && porAcomodar.length > 0 && (
        <section aria-label="Por acomodar" className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
          <h3 className="font-semibold">{porAcomodar.length === 1 ? "1 persona sin turno esta semana" : `${porAcomodar.length} personas sin turno esta semana`}</h3>
          <p className="mt-0.5 text-sm text-neutral-400">Tócala para acomodarla. Te decimos en qué turnos falta gente.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {porAcomodar.slice(0, 8).map((x) => <button key={x.id} type="button" onClick={() => setEditar({ emp: x.id, dia: null })} className={`${BOTON} flex items-center gap-2 text-left`}><Plus size={16} aria-hidden className="shrink-0 text-emerald-400" /><span><span className="font-medium">{x.nombre}</span> <span className="text-neutral-400">{area ? x.puesto : `${x.puesto}, ${areaDe(e, x.area)}`}</span></span></button>)}
            {porAcomodar.length > 8 && <span className="flex min-h-11 items-center text-sm text-neutral-400">y {porAcomodar.length - 8} más</span>}
          </div>
        </section>
      )}
      {pasada && <p className="text-sm text-neutral-400">Semana pasada: solo se puede consultar.</p>}
      {equipo.length > 0 && <div role="group" aria-label="Cómo llenar el horario" className={`grid gap-1 rounded-xl border border-white/10 p-1 ${pasada ? "grid-cols-2" : "grid-cols-3"} ${compacto ? "" : "max-w-xl"}`}>{([["turnos", "Llenar turnos"], ["persona", "Por persona"], ["turno", "Rellenar"]] as const).filter(([k]) => !pasada || k !== "turno").map(([k, t]) => <button key={k} type="button" aria-pressed={modo === k} onClick={() => { ultimoModo = k; setModo(k); setAviso(null); }} className={`min-h-10 cursor-pointer rounded-lg px-1 text-sm ${modo === k ? "bg-white/15 font-semibold" : "text-neutral-400"}`}>{t}</button>)}</div>}
      {llenando && equipo.length > 0 && (
        <section ref={barra} aria-label="Turno para rellenar" className={`sticky z-10 flex flex-col gap-1 rounded-2xl border border-white/15 bg-[#161616] p-3 ${celular ? "top-0" : "top-16 md:top-0"}`}>
          <div className={`flex gap-2 ${compacto ? "-mx-3 overflow-x-auto px-3 [scrollbar-width:none]" : "flex-wrap"}`}>
            {e.turnos.map((t) => <button key={t.id} type="button" aria-pressed={esPincel(t)} onClick={() => { setPincel(t); setCreando(false); }} className={`${PINCEL} ${esPincel(t) ? "border-emerald-400 bg-emerald-400/20 font-semibold text-emerald-200" : "border-white/15 hover:bg-white/5"}`}>{hora(t.ini)} a {hora(t.fin)}</button>)}
            <button type="button" aria-pressed={!pincel} onClick={() => { setPincel(null); setCreando(false); }} className={`${PINCEL} flex items-center gap-2 ${pincel ? "border-white/15 hover:bg-white/5" : "border-emerald-400 bg-emerald-400/20 font-semibold text-emerald-200"}`}><Eraser size={16} aria-hidden /> Descanso</button>
            <button type="button" aria-expanded={creando} onClick={() => setCreando(!creando)} className={`${PINCEL} flex items-center gap-2 border-dashed border-white/25 text-neutral-300`}><Plus size={16} aria-hidden /> Otro horario</button>
          </div>
          {creando && <OtroHorario choca={() => false} alCrear={(t) => { crearTurno(t.ini, t.fin); setPincel(t); setCreando(false); }} />}
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <label className={`flex min-h-11 cursor-pointer items-center gap-2 text-sm ${pincel ? "" : "invisible"}`}><input type="checkbox" checked={doble} onChange={() => setDoble(!doble)} className="size-5 accent-emerald-400" /> Sumar como doble</label>
            <button type="button" disabled={!fotos.length} onClick={deshacer} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-emerald-400 disabled:cursor-default disabled:text-neutral-500"><Undo2 size={16} aria-hidden /> Deshacer</button>
          </div>
          {aviso && <p role="status" className={`pb-1 text-sm ${aviso.alerta ? "text-amber-300" : "text-neutral-300"}`}>{aviso.texto}</p>}
        </section>
      )}
      {!pasada && (!porDia || modo === "turnos") && <p className="text-sm text-neutral-400">{modo === "turnos" ? "Toca un turno para elegir quién lo trabaja." : !llenando ? "Toca un día para poner o cambiar el turno. Toca un nombre para llenar varios días." : `${celular ? "Toca" : "Toca o arrastra sobre"} los días para ponerlo; toca otra vez para quitarlo. Con el nombre se llena de lunes a viernes.`}</p>}
      {llenando && porDia && <p className="text-sm text-neutral-400">Toca a quienes les toca ese turno.{delPincel && delPincel[dia].pide > 0 && ` Van ${delPincel[dia].hay} de ${delPincel[dia].pide}.`}</p>}
      {compacto && modo !== "turnos" && equipo.length > 0 && <button type="button" onClick={() => setVista(vista === "dia" ? "semana" : "dia")} className="-my-2 min-h-11 cursor-pointer self-end text-sm text-emerald-400">{vista === "dia" ? "Ver la semana" : "Ver por día"}</button>}
      {aviso && !llenando && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.05] py-1 pr-2 pl-4 text-sm">
          <p className={`py-2 ${aviso.alerta ? "text-amber-300" : ""}`}>{aviso.texto}</p>
          {fotos.length > 0 && <button type="button" onClick={() => { deshacer(); if (fotos.length > 1) setAviso({ texto: "Se deshizo el cambio." }); }} className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-2 font-medium text-emerald-400"><Undo2 size={16} aria-hidden /> Deshacer</button>}
        </div>
      )}

      {grande && modo !== "turnos" && (
        <div className="flex flex-wrap gap-2">
          <input type="search" aria-label="Buscar en el horario" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar nombre o puesto" className={`${CAMPO} w-full sm:w-64`} />
          <select aria-label="Filtrar por puesto" value={puesto} onChange={(ev) => setPuesto(ev.target.value)} className={`${CAMPO} flex-1 sm:flex-none`}><option value="">Todos los puestos</option>{puestos.map((p) => <option key={p}>{p}</option>)}</select>
          {(sinTurno > 0 || soloSin) && !vacia && <button type="button" aria-pressed={soloSin} onClick={() => setSoloSin(!soloSin)} className={`${BOTON} ${soloSin ? "border-emerald-400 bg-emerald-400/10 font-semibold" : ""}`}>Sin turno ({sinTurno})</button>}
          {!filtrando && <button type="button" onClick={() => setMovidos(grupos.every((g) => abierto(g.nombre)) === (equipo.length <= 40) ? grupos.map((g) => g.nombre) : [])} className={BOTON}>{grupos.every((g) => abierto(g.nombre)) ? "Cerrar grupos" : "Abrir grupos"}</button>}
        </div>
      )}
      {equipo.length > 0 && modo !== "turnos" && visibles.length === 0 && <p className="rounded-2xl border border-white/10 p-6 text-center text-sm text-neutral-400">Nadie coincide con la búsqueda.</p>}

      {equipo.length === 0 ? <p className="rounded-2xl border border-white/10 p-6 text-center text-sm text-neutral-400">Esta área no tiene gente. Asígnala desde la ficha de cada empleado.</p> : porDia ? (
        <>
          <div className="grid grid-cols-7 gap-1">
            {fechas.map((f, i) => <button key={f} type="button" aria-pressed={dia === i} aria-label={`Ver ${fechaLarga(f)}`} onClick={() => setDia(i)} className={`relative min-h-14 cursor-pointer rounded-xl text-center text-xs ${dia === i ? "bg-white/15" : "hover:bg-white/5"} ${f === hoy ? "text-emerald-400" : "text-neutral-400"} ${f < hoy ? "opacity-50" : ""}`}>{diaCorto(f)}<span className="block text-base font-semibold text-neutral-100">{numDia(f)}</span>{!vacia && pendientes.some((h) => h.i === i) && <span title="Falta gente" className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-400" />}</button>)}
          </div>
          {modo === "turnos" ? <VistaTurnos e={e} area={area} lunes={lunes} dia={dia} abrir={setPlaza} /> : <ul className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">{grande ? grupos.map(renglonGrupo) : equipo.map((x) => renglon(x))}{prestados.map((x) => renglon(x, true))}</ul>}
        </>
      ) : modo === "turnos" ? <VistaTurnos e={e} area={area} lunes={lunes} dia={null} abrir={setPlaza} /> : (
        <div role="grid" aria-label="Horario de la semana" className={`rounded-2xl border border-white/10 bg-white/[0.02] ${compacto ? "-mx-2 px-1.5 pb-1" : "px-2 pb-2"}`}>
          <div role="row" style={{ marginTop: 0, top: `calc(var(--tope) + ${alto}px)` }} className={`sticky z-[9] grid rounded-t-2xl bg-[#0d0d0d] ${cols} gap-1 py-1 ${celular ? "[--tope:0px]" : "[--tope:4rem] md:[--tope:0px]"}`}>
            <span />
            {fechas.map((f, i) => <span key={f} role="columnheader" className={`flex min-h-11 flex-col justify-center rounded-md text-center text-xs leading-4 ${f === hoy ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>{diaCorto(f)}<span className="block text-sm text-neutral-200">{numDia(f)}</span>{delPincel && llenando && delPincel[i].pide > 0 && <span className={`block ${delPincel[i].hay < delPincel[i].pide ? "font-semibold text-neutral-100" : "text-neutral-500"}`}>{delPincel[i].hay} de {delPincel[i].pide}</span>}</span>)}
            {!compacto && <span className="flex items-center justify-end pr-3 text-xs text-neutral-400">Horas</span>}
          </div>
          {grande ? grupos.map(filaGrupo) : equipo.map((x) => fila(x))}
          {prestados.map((x) => fila(x, true))}
        </div>
      )}

      {modo !== "turnos" && (!vacia || panel === "gente") && <Cobertura e={e} area={area} lunes={lunes} compacto={compacto} editando={panel === "gente"} editar={() => setPanel(panel === "gente" ? "" : "gente")} pasada={pasada} cols={cols} dia={porDia ? dia : null} />}

      {notas.length > 0 && (
        <details className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-sm" open={!compacto && notas.length < 6}>
          <summary className="cursor-pointer font-semibold">{notas.length} {notas.length === 1 ? "cosa" : "cosas"} por revisar</summary>
          <ul className="mt-2 flex max-h-72 flex-col gap-1 overflow-y-auto">{notas.map((n, i) => <li key={i}><strong className="font-semibold">{n.nombre}</strong> {n.texto}</li>)}</ul>
        </details>
      )}

      {!pasada && equipo.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {!vacia && hayPrevia && <button type="button" onClick={() => conFoto("Se copió la semana anterior.", () => copiarSemana(area, lunes))} className={BOTON}>Copiar semana anterior</button>}
          {!vacia && <button type="button" onClick={() => setPanel(panel === "plantilla" ? "" : "plantilla")} className={BOTON}>Semanas guardadas</button>}
          {area && <button type="button" onClick={() => setPanel(panel === "prestamo" ? "" : "prestamo")} className={BOTON}>Pedir gente prestada</button>}
        </div>
      )}
      {panel === "plantilla" && <Plantillas lista={plantillas} usar={(id) => conFoto("Se usó la semana guardada.", () => usarPlantilla(id, lunes))} guardar={(n) => { guardarPlantilla(area, lunes, n); setPanel(""); setAviso(null); }} />}
      {panel === "prestamo" && area && <Prestar e={e} area={area} lunes={lunes} listo={() => setPanel("")} />}

      {!pasada && !vacia && equipo.length > 0 && (
        <div className={`flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#161616] p-3 pl-4 ${estado === "publicado" ? "" : `sticky z-10 ${celular ? "bottom-24" : "bottom-3"}`}`}>
          <p className="min-w-0 text-sm text-neutral-300">{estado === "publicado" ? "El equipo ya lo ve en su celular." : estado === "revision" ? "RH lo está revisando." : faltan ? `Faltan ${faltan} lugares. Puedes publicar así.` : "Nadie lo ve hasta que lo publiques."}</p>
          <button type="button" disabled={estado === "publicado" || (estado === "revision" && quien === "encargado")} onClick={() => { publicarArea(area, lunes, quien); setFotos([]); setAviso(null); }} className={`${VERDE} shrink-0`}>
            {estado === "publicado" ? "Publicado" : estado === "revision" ? (quien === "rh" ? "Aprobar y publicar" : "Enviado a RH") : quien === "encargado" && e.vistoBueno ? "Enviar a RH" : "Publicar horario"}
          </button>
        </div>
      )}
      {plaza && <EditorPlaza e={e} area={area} lunes={lunes} plaza={plaza} celular={celular} cerrar={() => setPlaza(null)} guardar={guardarPlaza} />}
      {editar && <EditorTurno key={`${editar.emp}${editar.dia}`} e={e} area={area} lunes={lunes} emp={editar.emp} dia={editar.dia} quien={quien} celular={celular} cerrar={() => setEditar(null)} guardar={guardar} />}
    </div>
  );
}

function Cobertura({ e, area, lunes, compacto, editando, editar, pasada, cols, dia }: { e: Estado; area: string | null; lunes: string; compacto?: boolean; editando: boolean; editar: () => void; pasada: boolean; cols: string; dia: number | null }) {
  const filas = editando ? e.turnos.map((t) => cobertura(e, area, lunes).find((f) => f.t.id === t.id) ?? { t, dias: Array(7).fill({ hay: 0, pide: 0 }) as { hay: number; pide: number }[] }) : cobertura(e, area, lunes);
  const fechas = semanaDe(lunes), visibles = dia === null ? filas : filas.filter((f) => editando || f.dias[dia].hay || f.dias[dia].pide);
  return (
    <section className={`rounded-2xl border border-white/10 bg-white/[0.02] ${compacto ? "-mx-2 px-1.5 pb-2" : "px-2 pb-2"}`}>
      <div className="flex min-h-12 items-center justify-between gap-3 px-2"><h3 className="font-semibold">¿Hay suficiente gente?</h3>{!pasada && <button type="button" onClick={editar} className="min-h-11 cursor-pointer text-sm text-emerald-400">{editando ? "Listo" : "Cambiar cuánta necesito"}</button>}</div>
      {editando && <p className="px-2 pb-2 text-sm text-neutral-400">Escribe cuántas personas necesitas en cada turno. Sirve para todas las semanas.</p>}
      {visibles.map(({ t, dias }) => (
        <div key={t.id} className={dia === null ? `grid ${cols} items-center gap-1 border-t border-white/[0.07] py-1` : "grid min-h-12 grid-cols-[1fr_7rem] items-center border-t border-white/[0.07] px-2 py-1"}>
          <p className={dia !== null ? "text-sm" : compacto ? "text-xs font-medium" : "px-2 text-sm font-medium"}>{compacto && dia === null ? corto(t) : `${hora(t.ini)} a ${hora(t.fin)}`}</p>
          {dias.map((d, i) => dia !== null && i !== dia ? null : editando
            ? <input key={i} type="number" inputMode="numeric" min={0} max={99} value={d.pide} aria-label={`Gente necesaria ${diaCorto(fechas[i])}, ${corto(t)}`} onChange={(ev) => pedirGente(area, t.id, i, Number(ev.target.value) || 0)} className="min-h-11 w-full min-w-0 rounded-md border border-white/20 bg-[#111] text-center text-base [appearance:textfield]" />
            : dia !== null ? <p key={i} className={`text-right text-sm ${d.pide > d.hay ? "font-semibold text-red-300" : "text-neutral-400"}`}>{d.pide > d.hay ? `${d.pide - d.hay === 1 ? "Falta" : "Faltan"} ${d.pide - d.hay} de ${d.pide}` : `${d.hay} ${d.hay === 1 ? "persona" : "personas"}`}</p>
            : <p key={i} title={d.pide ? `Hay ${d.hay} de ${d.pide}` : `Hay ${d.hay}`} className={`rounded-md py-1.5 text-center text-sm tabular-nums ${d.pide > d.hay ? "font-semibold text-red-300" : d.pide ? "text-neutral-200" : "text-neutral-500"}`}>{d.hay || d.pide ? d.hay : ""}{d.pide > 0 && <span className="opacity-70">/{d.pide}</span>}</p>)}
        </div>
      ))}
      {visibles.length === 0 && <p className="px-2 pb-3 text-sm text-neutral-400">Aquí verás cuánta gente hay en cada turno.</p>}
    </section>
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
  const [fecha, setFecha] = useState(fechas[0]), [turno, setTurno] = useState(e.turnos[0].id), [buscar, setBuscar] = useState("");
  const t: TurnoGuardado = e.turnos.find((x) => x.id === turno)!, otros = equipoDe(e, null).filter((x) => x.area !== area && plano(`${x.nombre} ${x.puesto} ${areaDe(e, x.area)}`).includes(plano(buscar.trim()))).map((x) => ({ x, donde: ocupado(e, x.id, fecha, t), pedido: e.prestamos.some((p) => p.emp === x.id && p.fecha === fecha && p.turno === turno && p.estado === "pendiente") })).sort((a, b) => Number(!!a.donde) - Number(!!b.donde));
  return (
    <section className="rounded-2xl border border-white/15 p-4">
      <h3 className="font-semibold">Pedir gente prestada</h3>
      <p className="mt-1 text-sm text-neutral-400">El encargado de su área decide si te la presta.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-sm text-neutral-300">Día<select value={fecha} onChange={(ev) => setFecha(ev.target.value)} className={CAMPO}>{fechas.map((f) => <option key={f} value={f}>{diaCorto(f)} {numDia(f)}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-sm text-neutral-300">Turno<select value={turno} onChange={(ev) => setTurno(ev.target.value)} className={CAMPO}>{e.turnos.map((x) => <option key={x.id} value={x.id}>{corto(x)}</option>)}</select></label>
        <label className="flex flex-1 flex-col gap-1 text-sm text-neutral-300">Buscar<input type="search" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Nombre, puesto o área" className={CAMPO} /></label>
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
