"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Paperclip } from "lucide-react";
import { Etiqueta, Tarjeta } from "@/components/ui";
import { DIAS_CORRECCION, INICIO_REGISTROS, TEXTO_MARCA, enJornada, nombreDe, pedir, resumenDia, salidaPendiente, type Estado, type TipoMarca } from "@/lib/prototipo/tienda";
import { aCampo, deCampo, diaCorto, diasEntre, duracion, fechaDe, fechaLarga, hora, lunesDe, momento, numDia, rangoSemana, semanaDe, sumaDias } from "@/lib/prototipo/tiempo";
import { descargar } from "@/lib/prototipo/descargar";
import { csvHistorial, pdfHistorial } from "@/lib/prototipo/reporte";
import { Horas } from "./hoy";
import { BORDE, CAMPO, ESTADO_DIA, ESTADO_PETICION, H1, VERDE, type Ir } from "./piezas";

export function Semanas({ lunes, cambiar, desde, hasta }: { lunes: string; cambiar: (l: string) => void; desde: string; hasta: string }) {
  const flecha = "flex size-12 cursor-pointer items-center justify-center rounded-xl border border-white/20 hover:bg-white/5 disabled:cursor-default disabled:opacity-35";
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label="Semana anterior" disabled={lunes <= desde} onClick={() => cambiar(sumaDias(lunes, -7))} className={flecha}><ChevronLeft aria-hidden /></button>
      <p aria-live="polite" className="text-center font-semibold">{rangoSemana(lunes)}</p>
      <button type="button" aria-label="Semana siguiente" disabled={lunes >= hasta} onClick={() => cambiar(sumaDias(lunes, 7))} className={flecha}><ChevronRight aria-hidden /></button>
    </div>
  );
}

export function Historial({ e, ir }: { e: Estado; ir: Ir }) {
  const hoy = fechaDe(e.ahora), actual = lunesDe(hoy);
  const [lunes, setLunes] = useState(actual);
  const [periodo, setPeriodo] = useState<"semana" | "todo">("semana");
  const [aviso, setAviso] = useState("Incluye horarios, descansos, horas extra y correcciones.");
  const dias = semanaDe(lunes).filter((f) => f <= hoy).map((f) => resumenDia(e, e.yo, f)).filter((d) => d.estado !== "descanso");
  async function bajar(tipo: "pdf" | "csv") {
    const desde = periodo === "todo" ? INICIO_REGISTROS : lunes, fin = sumaDias(lunes, 6), hasta = periodo === "todo" || fin > hoy ? hoy : fin;
    const archivo = (tipo === "pdf" ? pdfHistorial : csvHistorial)(e, e.yo, desde, hasta);
    const listo = await descargar(archivo, `Historial ${nombreDe(e.yo)} ${desde} a ${hasta}.${tipo}`);
    setAviso(listo ? "Listo, busca el archivo en tus descargas." : "No se descargó el archivo. Intenta de nuevo.");
  }
  return (
    <>
      <h1 className={H1}>Mi historial</h1>
      <Semanas lunes={lunes} cambiar={setLunes} desde={INICIO_REGISTROS} hasta={actual} />
      <Tarjeta><Horas ordinarias={dias.reduce((t, d) => t + d.ordinarias, 0)} extra={dias.reduce((t, d) => t + d.extra, 0)} /></Tarjeta>
      <ul className="divide-y divide-white/10">
        {dias.map((d) => {
          const revision = e.peticiones.some((p) => p.emp === e.yo && p.tipo !== "documento" && p.fecha === d.fecha && p.estado === "pendiente");
          const est = ESTADO_DIA[d.estado];
          return (
            <li key={d.fecha}>
              <button type="button" onClick={() => ir(`dia:${d.fecha}`)} className="flex w-full cursor-pointer items-center gap-4 py-3 text-left">
                <span className="w-10 shrink-0 text-center"><span className="block text-sm text-neutral-400">{diaCorto(d.fecha)}</span><span className="text-xl font-semibold">{numDia(d.fecha)}</span></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium tabular-nums">{d.j.entrada ? `${hora(d.j.entrada.min)} a ${d.j.salida ? hora(d.j.salida.min) : "…"}` : est.texto}</span>
                  <span className={`block text-sm ${revision ? "text-amber-300" : est.color}`}>{revision ? "En revisión" : d.estado === "falta" ? "Subir justificante" : est.texto}</span>
                </span>
                {d.trabajado > 0 && <span className="shrink-0 text-right"><span className="block font-semibold">{duracion(d.trabajado)}</span>{d.extra > 0 && <span className="block text-sm text-sky-300">+{duracion(d.extra)}</span>}</span>}
                <ChevronRight size={18} aria-hidden className="shrink-0 text-neutral-500" />
              </button>
            </li>
          );
        })}
        {dias.length === 0 && <li className="py-6 text-center text-neutral-400">Sin registros esta semana</li>}
      </ul>
      <label className="flex flex-col gap-2 font-medium">Descargar
        <select value={periodo} onChange={(ev) => setPeriodo(ev.target.value as typeof periodo)} className={CAMPO}>
          <option value="semana">Semana del {rangoSemana(lunes)}</option>
          <option value="todo">Todo mi historial</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => void bajar("pdf")} className={VERDE}>PDF</button>
        <button type="button" onClick={() => void bajar("csv")} className={BORDE}>CSV (Excel)</button>
      </div>
      <p aria-live="polite" className="text-sm text-neutral-400">{aviso}</p>
    </>
  );
}

export function DetalleDia({ e, fecha, ir }: { e: Estado; fecha: string; ir: Ir }) {
  const d = resumenDia(e, e.yo, fecha), hoy = fechaDe(e.ahora), est = ESTADO_DIA[d.estado];
  const peticiones = e.peticiones.filter((p) => p.emp === e.yo && p.tipo !== "documento" && p.fecha === fecha).sort((a, b) => b.creada - a.creada);
  const faltaSalida = salidaPendiente(e, e.yo)?.fecha === fecha && (fecha < hoy || salidaPendiente(e, e.yo)!.vencida);
  const [form, setForm] = useState<"correccion" | "justificante" | null>(faltaSalida ? "correccion" : null);
  const limite = sumaDias(fecha, DIAS_CORRECCION), aTiempo = diasEntre(fecha, hoy) <= DIAS_CORRECCION;
  const justificando = peticiones.some((p) => p.tipo === "justificante" && p.estado !== "rechazada");
  const cerrar = () => setForm(null);

  return (
    <>
      <button type="button" onClick={() => ir("historial")} className="flex min-h-11 cursor-pointer items-center gap-2 self-start text-neutral-300"><ChevronLeft size={20} aria-hidden /> Historial</button>
      <div>
        <h1 className={H1}>{fechaLarga(fecha)}</h1>
        <p className={`mt-1 ${est.color}`}>{est.texto}{d.trabajado > 0 && `, ${duracion(d.trabajado)}`}</p>
        {d.turno && <p className="text-sm text-neutral-400">Tu turno: {hora(d.turno.ini)} a {hora(d.turno.fin)}, {d.turno.lugar}</p>}
      </div>

      {d.j.marcas.length > 0 && (
        <Tarjeta>
          <ul className="-my-3 divide-y divide-white/10">
            {d.j.marcas.map((m) => {
              const fuera = m.estado === "reemplazada" || m.estado === "rechazada";
              return (
                <li key={m.id} className={`flex items-center justify-between gap-3 py-3 ${fuera ? "text-neutral-500" : ""}`}>
                  <div>
                    <p className="font-medium">{TEXTO_MARCA[m.tipo]}</p>
                    <p className="text-sm text-neutral-400">{m.estado === "reemplazada" ? "Original, se corrigió" : m.estado === "rechazada" ? "RH no la aceptó" : m.estado === "por_revisar" ? `Por revisar. ${m.nota ?? ""}` : m.corregida ? "Corregida por RH" : m.sinEnviar ? "Guardada, sin enviar" : m.nota ?? d.turno?.lugar}</p>
                  </div>
                  <p className={`shrink-0 text-lg font-semibold ${fuera ? "line-through" : ""}`}>{hora(m.min)}</p>
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      )}

      {peticiones.map((p) => (
        <section key={p.id} className="flex flex-col gap-1 rounded-2xl border border-white/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">{p.tipo === "justificante" ? "Justificante" : p.tipo === "zona" ? "Checada fuera de zona" : `Corrección: ${TEXTO_MARCA[p.marca!].toLowerCase()} a las ${hora(p.min!)}`}</h2>
            <Etiqueta color={ESTADO_PETICION[p.estado].color}>{ESTADO_PETICION[p.estado].texto}</Etiqueta>
          </div>
          <p className="text-sm text-neutral-400">Enviaste: {p.motivo}{p.archivo && ` (${p.archivo})`}</p>
          {p.ajuste && <p className="text-sm text-sky-300">RH la dejó así: {p.ajuste}</p>}
          {p.estado !== "pendiente" && <p className="text-sm">RH: {p.respuesta || (p.estado === "aprobada" ? "Aprobada, sin comentarios." : "")}</p>}
          <p className="text-sm text-neutral-500">{momento(p.resuelta ?? p.creada)}</p>
        </section>
      ))}

      {form === "correccion" && <FormCorreccion e={e} fecha={fecha} fin={d.turno?.fin ?? 1020} marca={d.j.entrada ? "salida" : "entrada"} cerrar={cerrar} />}
      {form === "justificante" && <FormJustificante e={e} fecha={fecha} cerrar={cerrar} />}
      {!form && d.estado === "falta" && !justificando && <button type="button" onClick={() => setForm("justificante")} className={VERDE}>Subir justificante</button>}
      {!form && (aTiempo
        ? <><button type="button" onClick={() => setForm("correccion")} className={BORDE}>Pedir una corrección</button><p className="-mt-2 text-sm text-neutral-400">Tienes hasta el {fechaLarga(limite).toLowerCase()} ({DIAS_CORRECCION} días).</p></>
        : <p className="text-sm text-neutral-400">El plazo para pedir correcciones venció el {fechaLarga(limite).toLowerCase()}.</p>)}
    </>
  );
}

function FormCorreccion({ e, fecha, fin, marca, cerrar }: { e: Estado; fecha: string; fin: number; marca: TipoMarca; cerrar: () => void }) {
  const [tipo, setTipo] = useState<TipoMarca>(marca);
  const [cuando, setCuando] = useState(marca === "salida" ? aCampo(fin) : "08:00");
  const [motivo, setMotivo] = useState("");
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); pedir({ emp: e.yo, tipo: "correccion", fecha, marca: tipo, min: enJornada(e, e.yo, fecha, deCampo(cuando)), motivo: motivo.trim() }); cerrar(); }} className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Pedir corrección</h2>
      <label className="flex flex-col gap-2 font-medium">¿Qué hay que corregir?
        <select value={tipo} onChange={(ev) => setTipo(ev.target.value as TipoMarca)} className={CAMPO}>
          {Object.entries(TEXTO_MARCA).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-2 font-medium">Hora correcta
        <input type="time" required value={cuando} onChange={(ev) => setCuando(ev.target.value)} className={CAMPO} />
      </label>
      <label className="flex flex-col gap-2 font-medium">¿Qué pasó?
        <textarea required rows={3} value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Ej. Se me olvidó checar al salir" className={CAMPO} />
      </label>
      <button type="submit" disabled={!motivo.trim()} className={VERDE}>Enviar a Recursos Humanos</button>
      <button type="button" onClick={cerrar} className={BORDE}>Cancelar</button>
    </form>
  );
}

/** Reduce la foto para que quepa en el navegador (en la app real se sube al almacenamiento privado). */
async function miniatura(archivo: File): Promise<string | undefined> {
  if (!archivo.type.startsWith("image/")) return undefined;
  try {
    const img = await createImageBitmap(archivo), escala = Math.min(1, 700 / Math.max(img.width, img.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = img.width * escala;
    lienzo.height = img.height * escala;
    lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL("image/jpeg", 0.7);
  } catch {
    return undefined;
  }
}

function FormJustificante({ e, fecha, cerrar }: { e: Estado; fecha: string; cerrar: () => void }) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [motivo, setMotivo] = useState("");
  async function enviar() {
    if (!archivo) return;
    pedir({ emp: e.yo, tipo: "justificante", fecha, motivo: motivo.trim(), archivo: archivo.name, imagen: await miniatura(archivo) });
    cerrar();
  }
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); void enviar(); }} className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Subir justificante</h2>
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/30 p-4 text-center font-medium focus-within:border-emerald-400">
        <Paperclip size={24} aria-hidden className="text-emerald-400" />
        <span className="break-all">{archivo?.name ?? "Tomar foto o elegir archivo"}</span>
        <input type="file" accept="image/*,application/pdf" onChange={(ev) => setArchivo(ev.target.files?.[0] ?? null)} className="sr-only" />
      </label>
      <label className="flex flex-col gap-2 font-medium">Motivo
        <textarea required rows={2} value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Ej. Cita en el IMSS" className={CAMPO} />
      </label>
      <p className="text-sm text-neutral-400">Solo Recursos Humanos puede verlo.</p>
      <button type="submit" disabled={!archivo || !motivo.trim()} className={VERDE}>Enviar a Recursos Humanos</button>
      <button type="button" onClick={cerrar} className={BORDE}>Cancelar</button>
    </form>
  );
}
