"use client";

import { useState } from "react";
import { ChevronLeft, FileUp, Moon } from "lucide-react";
import { Etiqueta, Tarjeta, Titulo } from "@/components/ui";
import { leerArchivo } from "@/lib/prototipo/archivos";
import { descargar } from "@/lib/prototipo/descargar";
import { pdfHistorial } from "@/lib/prototipo/reporte";
import { areaDe, corridos, textoTurno, INICIO_REGISTROS, TIPOS_DOC, anotarDescarga, TEXTO_MARCA, darDeBaja, docDe, reactivar, editarEmpleado, empleadoDe, esNocturno, pedirDocumento, resumenDia, subirDocumento, type Estado, type Tallas, type TipoDoc } from "@/lib/prototipo/tienda";
import { diaCorto, duracion, fechaCorta, fechaDe, hora, lunesDe, momento, numDia, rangoSemana, semanaDe, sumaDias } from "@/lib/prototipo/tiempo";
import { BORDE, Celular, VERDE } from "./celular";
import { Semanas } from "../../trabajador/historial";
import { ESTADO_DIA, ESTADO_PETICION } from "../../trabajador/piezas";
import { CAMPO, CamposEmpleado } from "./alta";
import { pendientesDe } from "./lista";
import { VerDocumento } from "./ver-documento";

const PESTANAS = ["Resumen", "Historial semanal", "Expediente"] as const;

export function Ficha({ e, emp, volver }: { e: Estado; emp: string; volver: () => void }) {
  const x = empleadoDe(e, emp), p = x.baja ? [] : pendientesDe(e, x);
  const [ver, setVer] = useState<(typeof PESTANAS)[number]>("Resumen");
  return (
    <div className="max-w-6xl">
      <button type="button" onClick={volver} className="mb-3 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-neutral-300"><ChevronLeft size={18} aria-hidden /> Empleados</button>
      <Titulo descripcion={[x.id, x.puesto, x.servicio].filter(Boolean).join(" · ")}>{x.nombre}</Titulo>
      {p.length > 0 && <div className="-mt-4 mb-6 flex flex-wrap gap-2">{p.map((t) => <Etiqueta key={t} color={t === "Sin celular" || t === "Sin horario" ? "rojo" : "ambar"}>{t}</Etiqueta>)}</div>}
      {x.baja && <p className="mb-5 rounded-xl border border-white/15 bg-white/[0.04] p-4 text-sm">Causó baja el {fechaCorta(x.baja)} {x.baja.slice(0, 4)}. Ya no puede checar; su historial y expediente se conservan.</p>}
      <div className="mb-5 flex gap-1 border-b border-white/10">
        {PESTANAS.map((t) => <button key={t} type="button" aria-pressed={ver === t} onClick={() => setVer(t)} className={`min-h-11 cursor-pointer border-b-2 px-4 text-sm ${ver === t ? "border-emerald-400 font-semibold text-emerald-400" : "border-transparent text-neutral-400"}`}>{t}</button>)}
      </div>
      {ver === "Resumen" && <Resumen e={e} emp={emp} verHistorial={() => setVer("Historial semanal")} />}
      {ver === "Historial semanal" && <HistorialSemanal e={e} emp={emp} />}
      {ver === "Expediente" && <Expediente e={e} emp={emp} />}
    </div>
  );
}

function Resumen({ e, emp, verHistorial }: { e: Estado; emp: string; verHistorial: () => void }) {
  const x = empleadoDe(e, emp);
  const [borrador, setBorrador] = useState<typeof x | null>(null);
  const lunes = lunesDe(fechaDe(e.ahora)), semana = [lunes, sumaDias(lunes, 7)].find((l) => e.horarios[emp][l]?.dias?.some(Boolean));
  const datos = [["CURP", x.curp || "Sin registrar"], ["Teléfono", x.telefono || "Sin registrar"], ["Área", areaDe(e, x.area) + (x.encargado ? " (encargado)" : "")], ["Servicio", x.servicio || "Sin registrar"], ["Cliente o punto", x.cliente || "Sin registrar"], ["Lugar", x.lugar], ["Ingreso", `${fechaCorta(x.ingreso)} ${x.ingreso.slice(0, 4)}`]];
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <Cabeza titulo="Datos">{!borrador && <button type="button" onClick={() => setBorrador(x)} className={ENLACE}>Editar</button>}</Cabeza>
          {borrador ? (
            <form onSubmit={(ev) => { ev.preventDefault(); editarEmpleado(borrador); setBorrador(null); }}>
              <CamposEmpleado e={e} x={borrador} cambiar={setBorrador} fijo />
              <div className="mt-4 flex gap-2"><button type="submit" disabled={!borrador.nombre.trim() || !borrador.puesto.trim()} className={`${VERDE} disabled:opacity-40`}>Guardar</button><button type="button" onClick={() => setBorrador(null)} className={BORDE}>Cancelar</button></div>
            </form>
          ) : <dl className="divide-y divide-white/[0.07] text-sm">{datos.map(([q, v]) => <div key={q} className="flex justify-between gap-4 py-2.5"><dt className="shrink-0 text-neutral-400">{q}</dt><dd className={`min-w-0 text-right break-words ${v === "Sin registrar" ? "text-neutral-500" : ""}`}>{v}</dd></div>)}</dl>}
        </Tarjeta>
        <Tarjeta>
          <Celular e={e} emp={emp} />
          <div className="mt-5 flex items-start justify-between gap-3 border-t border-white/10 pt-5">
            <div><h2 className="text-lg font-semibold">Rostro</h2><p className="mt-1 text-sm text-neutral-400">Solo hace falta si va a checar en un kiosko. Se captura en Registrar rostros.</p></div>
            <span className="shrink-0"><Etiqueta color={x.rostro ? "verde" : "gris"}>{x.rostro ? "Registrado" : "Sin registrar"}</Etiqueta></span>
          </div>
        </Tarjeta>
      </div>
      <Tarjeta>
        <Cabeza titulo="Horario" nota={semana && rangoSemana(semana)}><button type="button" onClick={verHistorial} className={ENLACE}>Ver historial semanal</button></Cabeza>
        {semana ? (
          <ol className="grid gap-2 md:grid-cols-7">
            {semanaDe(semana).map((f, i) => {
              const t = e.horarios[emp][semana].dias![i], hoy = f === fechaDe(e.ahora);
              return (
                <li key={f} className={`flex items-center gap-4 rounded-xl border px-3 py-2.5 text-sm md:flex-col md:items-start md:gap-1 ${hoy ? "border-emerald-400/60 bg-emerald-400/10" : "border-white/10"}`}>
                  <span className={`w-14 shrink-0 md:w-auto ${hoy ? "text-emerald-300" : "text-neutral-400"}`}>{diaCorto(f)} {numDia(f)}</span>
                  {t ? <span className="flex gap-1 font-medium whitespace-nowrap md:flex-col md:gap-0">{corridos(t).map((b, k) => <span key={b.ini} className={k ? "md:mt-1.5 md:border-t md:border-white/10 md:pt-1.5" : ""}>{k > 0 && <span className="md:hidden">y </span>}{hora(b.ini)}<span className="md:hidden"> a </span><span className="md:block">{hora(b.fin)}{esNocturno(t) && <Moon size={13} aria-label="del día siguiente" className="ml-1 inline text-indigo-300" />}</span></span>)}</span> : <span className="text-neutral-500">Descansa</span>}
                </li>
              );
            })}
          </ol>
        ) : <p className="text-sm text-neutral-400">Aún no tiene. Créalo en el módulo Horarios.</p>}
      </Tarjeta>
      <TarjetaTallas e={e} emp={emp} />
      <Baja e={e} emp={emp} />
    </div>
  );
}

const ENLACE = "min-h-11 cursor-pointer text-sm text-emerald-400";
function Cabeza({ titulo, nota, children }: { titulo: string; nota?: string; children?: React.ReactNode }) {
  return <div className="mb-2 flex min-h-11 items-center justify-between gap-3"><h2 className="text-lg font-semibold">{titulo}{nota && <span className="ml-3 text-sm font-normal text-neutral-400">{nota}</span>}</h2>{children}</div>;
}

const TALLAS: [keyof Tallas, string][] = [["camisa", "Camisa"], ["polo", "Polo"], ["pantalon", "Pantalón"], ["calzado", "Calzado"], ["chaleco", "Chaleco"], ["casco", "Casco"]];

function TarjetaTallas({ e, emp }: { e: Estado; emp: string }) {
  const x = empleadoDe(e, emp);
  const [t, setT] = useState<Tallas | null>(null);
  return (
    <Tarjeta>
      <Cabeza titulo="Tallas">{!t && <button type="button" onClick={() => setT(x.tallas)} className={ENLACE}>Editar tallas</button>}</Cabeza>
      {t ? (
        <form onSubmit={(ev) => { ev.preventDefault(); editarEmpleado({ ...x, tallas: t }); setT(null); }}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{TALLAS.map(([k, n]) => <label key={k} className="flex flex-col gap-1 text-sm text-neutral-300">{n}<input value={t[k]} maxLength={6} onChange={(ev) => setT({ ...t, [k]: ev.target.value.toUpperCase() })} className={CAMPO} /></label>)}</div>
          <div className="mt-4 flex gap-2"><button type="submit" className={VERDE}>Guardar</button><button type="button" onClick={() => setT(null)} className={BORDE}>Cancelar</button></div>
        </form>
      ) : <dl className="grid grid-cols-3 gap-4 md:grid-cols-6">{TALLAS.map(([k, n]) => <div key={k}><dt className="text-sm text-neutral-400">{n}</dt><dd className="font-semibold">{x.tallas[k] || <span className="font-normal text-neutral-500">Sin talla</span>}</dd></div>)}</dl>}
    </Tarjeta>
  );
}

function Baja({ e, emp }: { e: Estado; emp: string }) {
  const x = empleadoDe(e, emp);
  const [seguro, setSeguro] = useState(false);
  if (x.baja) return <button type="button" onClick={() => reactivar(emp)} className={`${BORDE} self-start`}>Reactivar</button>;
  if (!seguro) return <button type="button" onClick={() => setSeguro(true)} className="min-h-11 cursor-pointer self-start px-1 text-sm text-red-400">Dar de baja</button>;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm xl:col-span-2">
      <p className="min-w-60 flex-1">{x.nombre} ya no podrá checar y saldrá de Horarios y Avisos. Su historial y expediente se conservan.</p>
      <button type="button" onClick={() => { darDeBaja(emp); setSeguro(false); }} className="min-h-11 cursor-pointer rounded-lg bg-red-400 px-4 font-semibold text-neutral-950">Sí, dar de baja</button>
      <button type="button" onClick={() => setSeguro(false)} className={BORDE}>Cancelar</button>
    </div>
  );
}

/** Semana por semana: lo que le tocaba y lo que registró. */
function HistorialSemanal({ e, emp }: { e: Estado; emp: string }) {
  const x = empleadoDe(e, emp), hoy = fechaDe(e.ahora), actual = lunesDe(hoy), h = e.horarios[emp];
  const inicio = x.ingreso > INICIO_REGISTROS ? x.ingreso : INICIO_REGISTROS;
  const publicadas = Object.keys(h).filter((l) => h[l].dias).sort(), primera = [lunesDe(inicio), publicadas[0] ?? actual, actual].sort()[0], ultima = [publicadas.at(-1) ?? actual, actual].sort()[1];
  const [lunes, setLunes] = useState(actual);
  const [aviso, setAviso] = useState("");
  const domingo = sumaDias(lunes, 6), dias = semanaDe(lunes).map((f) => resumenDia(e, emp, f));
  const suma = (k: "ordinarias" | "extra") => duracion(dias.reduce((t, d) => t + d[k], 0)), faltas = dias.filter((d) => d.estado === "falta").length;
  const peticiones = e.peticiones.filter((p) => p.emp === emp && p.tipo !== "documento" && p.fecha >= lunes && p.fecha <= domingo);
  async function bajar(desde: string, hasta: string) {
    const ok = await descargar(pdfHistorial(e, emp, desde, hasta), `Historial ${x.nombre} ${desde} a ${hasta}.pdf`);
    if (ok) anotarDescarga(emp, "RH", `Historial del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`);
    setAviso(ok ? "Descargado" : "No se descargó. Intenta de nuevo.");
  }
  const desdeSemana = lunes < inicio ? inicio : lunes, hastaSemana = domingo > hoy ? hoy : domingo;
  const filas = dias.map((d) => {
    const futuro = d.fecha > hoy;
    return {
      d, turno: d.turno ? textoTurno(d.turno) : "Descansa", descanso: d.j.descansos.map((y) => `${hora(y.ini)} a ${y.fin ? hora(y.fin) : "…"}`).join(", "),
      estado: futuro ? (d.turno ? "Por venir" : "") : d.estado === "descanso" ? "" : d.estado === "sin_salida" ? "Falta su salida" : ESTADO_DIA[d.estado].texto,
      color: futuro ? "text-neutral-500" : ESTADO_DIA[d.estado].color,
      extra: [d.j.marcas.some((m) => m.estado === "por_revisar") && "Por revisar", d.j.marcas.some((m) => m.corregida && m.estado === "ok") && "Corregido"].filter(Boolean).join(", "),
    };
  });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="w-full sm:w-80"><Semanas lunes={lunes} cambiar={(l) => { setLunes(l); setAviso(""); }} desde={primera} hasta={ultima} /></div>
        <div className="flex flex-wrap items-center gap-2">
          {aviso && <span role="status" className="mr-1 text-sm text-neutral-400">{aviso}</span>}
          <button type="button" disabled={desdeSemana > hastaSemana} onClick={() => void bajar(desdeSemana, hastaSemana)} className={`${BORDE} disabled:opacity-40`}>PDF de esta semana</button>
          <button type="button" disabled={inicio > hoy} onClick={() => void bajar(inicio, hoy)} className={`${BORDE} disabled:opacity-40`}>PDF de todo</button>
        </div>
      </div>
      <dl className="mb-4 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">{[["Horas ordinarias", suma("ordinarias")], ["Horas extra", suma("extra")], ["Faltas sin justificar", faltas]].map(([q, v]) => <div key={q} className="flex flex-col-reverse justify-end p-4 md:px-6"><dt className="text-sm text-neutral-400">{q}</dt><dd className="text-xl font-semibold tracking-tight md:text-2xl">{v}</dd></div>)}</dl>

      <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] xl:block">
        <table className="w-full table-fixed text-sm">
          <colgroup><col className="w-[11%]" /><col className="w-[20%]" /><col className="w-[11%]" /><col className="w-[20%]" /><col className="w-[11%]" /><col className="w-[12%]" /><col className="w-[15%]" /></colgroup>
          <thead className="border-b border-white/10 text-left text-neutral-400"><tr>{["Día", "Turno", "Entrada", "Descanso", "Salida", "Horas", "Estado"].map((t) => <th key={t} className="px-4 py-3 font-medium">{t}</th>)}</tr></thead>
          <tbody className="divide-y divide-white/10">
            {filas.map(({ d, turno, descanso, estado, color, extra }) => (
              <tr key={d.fecha} className={`h-14 ${d.fecha === hoy ? "bg-emerald-400/[0.08]" : ""}`}>
                <td className="px-4 font-medium">{diaCorto(d.fecha)} {numDia(d.fecha)}</td>
                <td className={`px-4 ${d.turno ? "" : "text-neutral-500"}`}>{turno}</td>
                <td className="px-4 tabular-nums">{d.j.entrada && hora(d.j.entrada.min)}</td>
                <td className="px-4 text-neutral-400">{descanso}</td>
                <td className="px-4 tabular-nums">{d.j.salida && hora(d.j.salida.min)}</td>
                <td className="px-4 font-medium">{d.trabajado > 0 && duracion(d.trabajado)}{d.extra > 0 && <span className="block text-xs font-normal text-sky-300">{duracion(d.extra)} extra</span>}</td>
                <td className={`px-4 ${color}`}>{estado}{extra && <span className="block text-xs text-amber-300">{extra}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03] xl:hidden">
        {filas.map(({ d, turno, descanso, estado, color, extra }) => (
          <li key={d.fecha} className={`flex gap-4 p-4 text-sm ${d.fecha === hoy ? "bg-emerald-400/[0.08]" : ""}`}>
            <p className="w-9 shrink-0 text-center"><span className="block text-neutral-400">{diaCorto(d.fecha)}</span><span className="text-lg font-semibold">{numDia(d.fecha)}</span></p>
            <div className="min-w-0 flex-1">
              {d.j.entrada ? <><p className="font-medium">{hora(d.j.entrada.min)} a {d.j.salida ? hora(d.j.salida.min) : "…"}</p>{descanso && <p className="text-neutral-400">Descanso {descanso}</p>}<p className="text-neutral-500">Turno {turno}</p></> : <p className={d.turno ? "" : "text-neutral-500"}>{d.turno && "Turno "}{turno}</p>}
            </div>
            <div className="shrink-0 text-right">{d.trabajado > 0 && <p className="font-semibold">{duracion(d.trabajado)}</p>}<p className={color}>{estado}</p>{extra && <p className="text-xs text-amber-300">{extra}</p>}</div>
          </li>
        ))}
      </ul>
      {peticiones.length > 0 && (
        <section className="mt-5 text-sm">
          <h3 className="mb-2 text-base font-semibold">Peticiones de esta semana</h3>
          <ul className="flex flex-col gap-2">{peticiones.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1"><Etiqueta color={ESTADO_PETICION[p.estado].color}>{ESTADO_PETICION[p.estado].texto}</Etiqueta><span>{fechaCorta(p.fecha)}: {p.tipo === "justificante" ? "justificante de falta" : `${TEXTO_MARCA[p.marca!].toLowerCase()} a las ${hora(p.min!)}`}</span><span className="text-neutral-400">{p.motivo}</span></li>)}</ul>
        </section>
      )}
      {lunes < lunesDe(INICIO_REGISTROS) && <p className="mt-3 text-sm text-neutral-400">De esta semana solo hay horario: los registros empiezan el {fechaCorta(INICIO_REGISTROS)}.</p>}
    </div>
  );
}

function Expediente({ e, emp }: { e: Estado; emp: string }) {
  const [error, setError] = useState<{ tipo: TipoDoc; texto: string } | null>(null);
  const acceso = e.accesos[emp], movimientos = e.bitacora.filter((b) => b.emp === emp).reverse();
  async function subir(tipo: TipoDoc, f?: File) {
    if (!f) return;
    const a = await leerArchivo(f);
    if ("error" in a) setError({ tipo, texto: a.error }); else { setError(null); subirDocumento(emp, tipo, a.nombre, a.datos, "rh"); }
  }
  return (
    <div>
      <p className="mb-4 text-sm text-amber-300">Es una prueba: no subas documentos reales.</p>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {(Object.keys(TIPOS_DOC) as TipoDoc[]).map((t) => {
          const d = docDe(e, emp, t), pedido = e.pedidos[emp].includes(t);
          const estado = d ? { pendiente: ["Por revisar", "ambar"], aceptado: ["Aceptado", "verde"], rechazado: ["Se pidió otra copia", "rojo"], reemplazado: ["", ""] }[d.estado] : t === "contrato" ? ["Falta subirlo", "ambar"] : pedido ? ["Por entregar", "ambar"] : ["No se pide", "gris"];
          return (
            <li key={t} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
              <div className="min-w-52 flex-1"><h2 className="font-medium">{TIPOS_DOC[t]}</h2><p className="text-sm text-neutral-400">{d ? `${d.por === "rh" ? "Lo subió RH" : "Lo subió desde su celular"} el ${momento(d.t)}` : t === "contrato" ? "Solo lo sube RH. La persona puede verlo." : pedido ? "Se lo pediste a la persona" : "Opcional"}</p></div>
              <div className="w-36"><Etiqueta color={estado[1]}>{estado[0]}</Etiqueta></div>
              <div className="flex flex-wrap items-center gap-2 md:w-72 md:justify-end">
                {d && d.estado !== "rechazado" && <VerDocumento e={e} d={d} quien="RH" compacto />}
                {t !== "contrato" && !d && <button type="button" onClick={() => pedirDocumento(emp, t, !pedido)} className={BORDE}>{pedido ? "Ya no pedir" : "Pedir"}</button>}
                <label className={`${BORDE} flex items-center gap-2 focus-within:border-emerald-400`}><FileUp size={16} aria-hidden /> {d ? "Reemplazar" : "Subir"}<input type="file" aria-label={`Subir ${TIPOS_DOC[t]}`} accept="image/*,application/pdf" onChange={(ev) => void subir(t, ev.target.files?.[0])} className="sr-only" /></label>
              </div>
              {error?.tipo === t && <p role="alert" className="w-full text-sm text-red-400">{error.texto}</p>}
            </li>
          );
        })}
        <li className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
          <div className="min-w-52 flex-1"><h2 className="font-medium">Acuerdo y aviso de privacidad</h2><p className="text-sm text-neutral-400">{acceso.documentos === undefined ? "Los acepta al ligar su celular" : `Aceptados el ${momento(acceso.documentos)}`}</p></div>
          <div className="w-36"><Etiqueta color={acceso.documentos === undefined ? "ambar" : "verde"}>{acceso.documentos === undefined ? "Pendiente" : "Aceptado"}</Etiqueta></div>
        </li>
      </ul>
      <details className="mt-5 text-sm">
        <summary className="min-h-11 cursor-pointer">Quién vio o cambió algo ({movimientos.length})</summary>
        <ul className="mt-1 flex flex-col gap-1 text-neutral-400">{movimientos.map((b, i) => <li key={i}>{momento(b.t)} {b.quien}: {b.que}</li>)}{movimientos.length === 0 && <li>Sin movimientos todavía.</li>}</ul>
      </details>
    </div>
  );
}
