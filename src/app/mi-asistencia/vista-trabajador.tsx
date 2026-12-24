"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, Shirt, UserRound } from "lucide-react";
import { Tarjeta } from "@/components/ui";
import { DOCUMENTOS, EMPLEADO, HOY, SEMANAS, TOPE_SEMANAL, fmtDuracion, sumar, type Dia } from "./datos-ejemplo";

type Pantalla = "hoy" | "historial" | "correccion" | "datos";
type Solicitud = { hora: string; motivo: string };

const SECCIONES = [
  { id: "hoy", texto: "Hoy", icono: Clock },
  { id: "historial", texto: "Historial", icono: CalendarDays },
  { id: "datos", texto: "Mis datos", icono: UserRound },
] as const;

const H1 = "text-3xl font-semibold tracking-tight";
const BOTON = "min-h-12 cursor-pointer rounded-xl px-4 font-semibold";
const BORDE = "border border-white/20 hover:bg-white/5";
const CAMPO = "w-full rounded-xl border border-white/25 bg-white/[0.03] px-4 py-3 text-base";

/** "17:10" → "5:10 p.m." */
function hora12(hora: string) {
  const [h, m] = hora.split(":");
  return `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "a.m." : "p.m."}`;
}

export function VistaTrabajador() {
  const [pantalla, setPantalla] = useState<Pantalla>("hoy");
  const [solicitud, setSolicitud] = useState<Solicitud | null>(null);
  const corregir = () => setPantalla("correccion");

  return (
    <div className="mx-auto max-w-lg">
      {/* Barra del prototipo: se quita cuando la vista sea para trabajadores reales. */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/5 px-4 text-sm">
        <Link href="/admin" className="flex min-h-11 items-center gap-1 font-semibold text-emerald-400"><ChevronLeft size={18} aria-hidden /> Volver a RH</Link>
        <p className="text-neutral-300">Datos inventados</p>
      </div>
      <header className="px-4 pt-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="h-5 w-auto" />
      </header>

      <main className="flex flex-col gap-5 px-4 pt-6 pb-32">
        {pantalla === "hoy" && <Hoy solicitud={solicitud} corregir={corregir} verHistorial={() => setPantalla("historial")} />}
        {pantalla === "historial" && <Historial solicitud={solicitud} corregir={corregir} />}
        {pantalla === "correccion" && <Correccion solicitud={solicitud} enviar={setSolicitud} volver={() => setPantalla("historial")} />}
        {pantalla === "datos" && <MisDatos />}
      </main>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-[#0b0b0b]">
        <div className="mx-auto grid max-w-lg grid-cols-3 px-3 pt-2 pb-4">
          {SECCIONES.map(({ id, texto, icono: Icono }) => {
            const activa = pantalla === id || (id === "historial" && pantalla === "correccion");
            return (
              <button key={id} type="button" onClick={() => setPantalla(id)} aria-current={activa ? "page" : undefined}
                className={`flex cursor-pointer flex-col items-center gap-1 py-2 text-sm ${activa ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>
                <Icono size={24} aria-hidden /> {texto}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function Horas({ dias }: { dias: Dia[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="flex flex-col-reverse">
        <dt className="text-sm text-neutral-400">Horas ordinarias</dt>
        <dd className="text-2xl font-semibold tracking-tight">{fmtDuracion(sumar(dias, "ordinarias"))}</dd>
      </div>
      <div className="flex flex-col-reverse">
        <dt className="text-sm text-neutral-400">Horas extra</dt>
        <dd className="text-2xl font-semibold tracking-tight text-sky-300">{fmtDuracion(sumar(dias, "extra"))}</dd>
      </div>
    </dl>
  );
}

function Hoy({ solicitud, corregir, verHistorial }: { solicitud: Solicitud | null; corregir: () => void; verHistorial: () => void }) {
  const semana = SEMANAS[SEMANAS.length - 1];
  const hoy = semana.dias[semana.dias.length - 1];
  const avance = Math.min(100, (sumar(semana.dias, "ordinarias") / TOPE_SEMANAL) * 100);
  return (
    <>
      <div>
        <h1 className={H1}>Hola, {EMPLEADO.nombre.split(" ")[0]}</h1>
        <p className="mt-1 text-neutral-400">{HOY.fecha}</p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl bg-emerald-400 p-5 text-[#04130c]">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Estás en turno</h2>
          <p className="text-sm">{EMPLEADO.lugar}</p>
        </div>
        <div>
          <p className="text-5xl font-semibold tracking-tighter tabular-nums">{fmtDuracion(hoy.ordinarias)}</p>
          <p className="mt-1 text-sm">trabajados hoy, hasta las {HOY.hora}</p>
        </div>
        <dl className="grid grid-cols-3 gap-3 border-t border-black/25 pt-3">
          {[["Entrada", hoy.entrada], ["Descanso", hoy.descanso ?? "Pendiente"], ["Salida", hoy.salida ?? "Pendiente"]].map(([que, valor]) => (
            <div key={que}>
              <dt className="text-sm">{que}</dt>
              <dd className="font-semibold">{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <button type="button" onClick={corregir}
        className="flex cursor-pointer items-center gap-3 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4 text-left text-amber-300">
        <CircleAlert size={24} aria-hidden className="shrink-0" />
        <span className="flex-1">
          <span className="block font-semibold">{solicitud ? "Tu corrección está en revisión" : "Ayer no se registró tu salida"}</span>
          <span className="block text-sm text-amber-100">{solicitud ? "Ver lo que pediste" : "Revísalo y pide la corrección"}</span>
        </span>
        <ChevronRight size={20} aria-hidden />
      </button>

      <Tarjeta>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">Esta semana</h2>
          <p className="text-sm text-neutral-400">{semana.rango}</p>
        </div>
        <Horas dias={semana.dias} />
        <div aria-hidden className="my-4 h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-emerald-400" style={{ width: `${avance}%` }} />
        </div>
        <p className="text-sm text-neutral-400">
          El máximo ordinario en 2027 es de {fmtDuracion(TOPE_SEMANAL)} por semana. El miércoles aún no se suma: falta confirmar tu salida.
        </p>
      </Tarjeta>

      <button type="button" onClick={verHistorial} className={`${BOTON} ${BORDE}`}>Ver mi historial</button>
    </>
  );
}

function Historial({ solicitud, corregir }: { solicitud: Solicitud | null; corregir: () => void }) {
  const [i, setI] = useState(SEMANAS.length - 1);
  const [aviso, setAviso] = useState("Incluye fechas, horarios, descansos y horas extra.");
  const semana = SEMANAS[i];
  const flecha = `flex size-12 cursor-pointer items-center justify-center rounded-xl ${BORDE} disabled:cursor-default disabled:opacity-35`;
  const descargar = (tipo: string) => setAviso(`Ejemplo: aquí se descargaría el ${tipo} de la semana del ${semana.rango}.`);
  return (
    <>
      <h1 className={H1}>Mi historial</h1>
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Semana anterior" disabled={i === 0} onClick={() => setI(i - 1)} className={flecha}><ChevronLeft aria-hidden /></button>
        <p aria-live="polite" className="font-semibold">{semana.rango}</p>
        <button type="button" aria-label="Semana siguiente" disabled={i === SEMANAS.length - 1} onClick={() => setI(i + 1)} className={flecha}><ChevronRight aria-hidden /></button>
      </div>
      <Tarjeta><Horas dias={semana.dias} /></Tarjeta>

      <ul className="divide-y divide-white/10">
        {semana.dias.map((d) => (
          <li key={d.id} className="flex items-center gap-4 py-3">
            <p className="w-10 shrink-0 text-center"><span className="block text-sm text-neutral-400">{d.corto}</span><span className="text-xl font-semibold">{d.numero}</span></p>
            <div className="min-w-0 flex-1">
              <p className="font-medium tabular-nums">{d.entrada} a {d.salida ?? "…"}</p>
              <p className="text-sm text-neutral-400">
                {d.estado === "falta_salida" ? "Falta tu salida" : d.descanso ? `Descanso ${d.descanso}` : d.estado === "en_turno" ? "Hoy" : "Sin descanso registrado"}
              </p>
            </div>
            {d.estado === "falta_salida" ? (
              <button type="button" onClick={corregir} className="min-h-11 cursor-pointer rounded-xl bg-amber-300 px-4 text-sm font-semibold text-neutral-950">
                {solicitud ? "En revisión" : "Corregir"}
              </button>
            ) : (
              <div className="shrink-0 text-right">
                <p className="font-semibold">{fmtDuracion(d.ordinarias + d.extra)}</p>
                <p className={`text-sm ${d.extra ? "text-sky-300" : "text-neutral-400"}`}>
                  {d.extra ? `+${fmtDuracion(d.extra)} extra` : d.estado === "en_turno" ? "En turno" : "Completo"}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => descargar("PDF")} className={`${BOTON} bg-emerald-400 text-neutral-950`}>Descargar PDF</button>
        <button type="button" onClick={() => descargar("CSV")} className={`${BOTON} ${BORDE}`}>Descargar CSV</button>
      </div>
      <p aria-live="polite" className="text-sm text-neutral-400">{aviso}</p>
    </>
  );
}

function Correccion({ solicitud, enviar, volver }: { solicitud: Solicitud | null; enviar: (s: Solicitud | null) => void; volver: () => void }) {
  const [hora, setHora] = useState(solicitud?.hora ?? "17:10");
  const [motivo, setMotivo] = useState(solicitud?.motivo ?? "");
  const renglones = [
    { que: "Entrada", nota: `Rostro, ${EMPLEADO.lugar}`, valor: "8:10 a.m." },
    { que: "Descanso", nota: "1 hora", valor: "1:00 a 2:00 p.m." },
    { que: "Salida", nota: solicitud ? "Propuesta, sin aprobar" : "No se registró", valor: solicitud ? hora12(solicitud.hora) : "Sin registro" },
  ];
  return (
    <>
      <button type="button" onClick={volver} className="flex min-h-11 cursor-pointer items-center gap-2 self-start text-neutral-300"><ChevronLeft size={20} aria-hidden /> Historial</button>
      <div>
        <h1 className={H1}>Miércoles 13 de enero</h1>
        <p className="mt-1 text-amber-300">{solicitud ? "Corrección en revisión" : "Falta registrar tu salida"}</p>
      </div>
      <Tarjeta>
        <ul className="-my-3 divide-y divide-white/10">
          {renglones.map((r) => (
            <li key={r.que} className="flex items-center justify-between py-3">
              <div><p className="font-medium">{r.que}</p><p className="text-sm text-neutral-400">{r.nota}</p></div>
              <p className={`text-lg font-semibold ${r.que === "Salida" ? "text-amber-300" : ""}`}>{r.valor}</p>
            </li>
          ))}
        </ul>
      </Tarjeta>

      {solicitud ? (
        <section role="status" className="flex flex-col gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-400/10 p-5">
          <h2 className="text-xl font-semibold text-emerald-300">Solicitud enviada</h2>
          <p>Salida que pediste: <strong>{hora12(solicitud.hora)}</strong></p>
          <p>Aquí verás la respuesta de Recursos Humanos.</p>
          <button type="button" onClick={() => enviar(null)} className={`${BOTON} ${BORDE} self-start`}>Cambiar solicitud</button>
        </section>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); enviar({ hora, motivo }); }} className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold">Pedir corrección</h2>
            <p className="text-neutral-400">Tienes hasta el 28 de enero (15 días).</p>
          </div>
          <label className="flex flex-col gap-2 font-medium">¿A qué hora saliste?
            <input type="time" required value={hora} onChange={(e) => setHora(e.target.value)} className={CAMPO} />
          </label>
          <label className="flex flex-col gap-2 font-medium">¿Qué pasó?
            <textarea required rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej. El checador no me reconoció al salir" className={`${CAMPO} font-normal`} />
          </label>
          <button type="submit" className={`${BOTON} bg-emerald-400 text-neutral-950`}>Enviar a Recursos Humanos</button>
        </form>
      )}

      <section className="flex flex-col gap-2 border-t border-white/10 pt-4 text-sm">
        <h2 className="text-base font-semibold">Cambios a este registro</h2>
        <p className="flex justify-between gap-3">Entrada registrada <span className="text-neutral-400">13 ene, 8:10 a.m.</span></p>
        {solicitud && <p className="flex justify-between gap-3">Pediste corregir la salida <span className="text-neutral-400">14 ene, {HOY.hora}</span></p>}
        <p className="text-neutral-400">El registro original nunca se borra. Toda corrección queda anotada con quién la hizo y cuándo.</p>
      </section>
    </>
  );
}

function MisDatos() {
  const [verCurp, setVerCurp] = useState(false);
  const datos = [
    ["CURP", verCurp ? EMPLEADO.curp : "•••• •••• •••• ••"],
    ["Empresa", EMPLEADO.empresa],
    ["RFC", EMPLEADO.rfc],
    ["Lugar", EMPLEADO.lugar],
  ];
  return (
    <>
      <div>
        <h1 className={H1}>{EMPLEADO.nombre}</h1>
        <p className="mt-1 text-neutral-400">{EMPLEADO.puesto}</p>
      </div>
      <Tarjeta>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">En tu registro</h2>
          <button type="button" onClick={() => setVerCurp(!verCurp)} className="min-h-11 cursor-pointer text-sm font-semibold text-emerald-400">{verCurp ? "Ocultar CURP" : "Mostrar CURP"}</button>
        </div>
        <dl className="flex flex-col gap-2">
          {datos.map(([que, valor]) => (
            <div key={que} className="flex gap-3"><dt className="w-24 shrink-0 text-neutral-400">{que}</dt><dd>{valor}</dd></div>
          ))}
        </dl>
      </Tarjeta>
      <section>
        <h2 className="mb-1 font-semibold">Documentos y privacidad</h2>
        {DOCUMENTOS.map((d) => (
          <details key={d.nombre} className="group border-b border-white/10">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3">
              <span><span className="block font-medium">{d.nombre}</span><span className="block text-sm text-emerald-300">{d.estado}</span></span>
              <ChevronDown size={20} aria-hidden className="shrink-0 text-neutral-400 group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-neutral-300">{d.detalle}</p>
          </details>
        ))}
      </section>
      <Tarjeta className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold">Mis uniformes</h2><p className="text-sm text-neutral-400">2 playeras talla M, entregadas</p></div>
        <Shirt size={26} aria-hidden className="shrink-0 text-emerald-400" />
      </Tarjeta>
    </>
  );
}
