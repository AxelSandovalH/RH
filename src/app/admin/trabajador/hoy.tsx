"use client";

import { useState } from "react";
import { CalendarDays, ChevronRight, CircleAlert, Megaphone } from "lucide-react";
import { Tarjeta } from "@/components/ui";
import { EMPLEADOS, TOPE_SEMANAL, YO, esNocturno, jornadaActual, leerAviso, pedir, resumenDia, salidaPendiente, sigoTrabajando, turnoDe, type Estado } from "@/lib/prototipo/tienda";
import { duracion, fechaDe, fechaLarga, hora, lunesDe, rangoSemana, semanaDe, sumaDias } from "@/lib/prototipo/tiempo";
import { Checador } from "./checador";
import { H1, type Ir } from "./piezas";

export function Hoy({ e, ir }: { e: Estado; ir: Ir }) {
  const hoy = fechaDe(e.ahora), lunes = lunesDe(hoy);
  const [ajustar, setAjustar] = useState(false); // hoja "¿A qué hora saliste?"
  const dias = semanaDe(lunes).filter((f) => f <= hoy).map((f) => resumenDia(e, YO, f));
  const ordinarias = dias.reduce((t, d) => t + d.ordinarias, 0), extra = dias.reduce((t, d) => t + d.extra, 0);
  const avisos = e.avisos.filter((a) => !a.retirado && !a.leidos.includes(YO)).sort((a, b) => Number(b.importante) - Number(a.importante) || b.creado - a.creado);
  const aviso = avisos[0];
  const manana = sumaDias(hoy, 1), sigue = turnoDe(e, YO, manana);

  // Lo importante va antes del botón de checar, salvo que ya haya una pregunta pendiente arriba.
  const olvido = salidaPendiente(e, YO), arriba = !!aviso?.importante && !(olvido?.vencida && !olvido.enPausa);
  const tarjetaAviso = aviso && (
    <section aria-label="Aviso de la empresa" className={`rounded-2xl border p-4 ${aviso.importante ? "border-sky-300/50 bg-sky-300/10" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex gap-3">
        <Megaphone size={22} aria-hidden className="mt-0.5 shrink-0 text-sky-300" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">{aviso.titulo}</h2>
          <p className="mt-1 text-sm break-words text-neutral-300">{aviso.texto}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        {avisos.length > 1 ? <button type="button" onClick={() => ir("avisos")} className="min-h-11 cursor-pointer text-sm text-neutral-300 underline">{avisos.length - 1} más sin leer</button> : <span />}
        <button type="button" onClick={() => leerAviso(YO, aviso.id)} className="min-h-11 cursor-pointer rounded-xl bg-sky-300 px-5 font-semibold text-neutral-950">Enterado</button>
      </div>
    </section>
  );

  return (
    <>
      <div>
        <h1 className={H1}>Hola, {EMPLEADOS.find((x) => x.id === YO)!.nombre.split(" ")[0]}</h1>
        <p className="mt-1 text-neutral-400">{fechaLarga(hoy)}, {hora(e.ahora % 1440)}</p>
      </div>

      <OlvidoSalida e={e} ir={ir} yaMeFui={() => setAjustar(true)} />
      {arriba && tarjetaAviso}
      <Checador key={jornadaActual(e, YO).fecha} e={e} ajustar={ajustar} setAjustar={setAjustar} />
      {!arriba && tarjetaAviso}

      <button type="button" onClick={() => ir("horario")} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left">
        <CalendarDays size={22} aria-hidden className="shrink-0 text-emerald-400" />
        <span className="flex-1"><span className="block text-sm text-neutral-400">Mañana</span><span className="block font-semibold">{sigue ? `${hora(sigue.ini)} a ${hora(sigue.fin)}` : "Descansas"}</span>{sigue && <span className="block text-sm text-neutral-400">{sigue.lugar}{esNocturno(sigue) && ", nocturno"}</span>}</span>
        <ChevronRight size={20} aria-hidden className="text-neutral-400" />
      </button>

      <Tarjeta>
        <div className="mb-3 flex items-baseline justify-between"><h2 className="font-semibold">Esta semana</h2><p className="text-sm text-neutral-400">{rangoSemana(lunes)}</p></div>
        <Horas ordinarias={ordinarias} extra={extra} />
        <div aria-hidden className="my-4 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-emerald-400" style={{ width: `${Math.min(100, (ordinarias / TOPE_SEMANAL) * 100)}%` }} /></div>
        <p className="text-sm text-neutral-400">El máximo ordinario en 2027 es de {duracion(TOPE_SEMANAL)} por semana.</p>
      </Tarjeta>
    </>
  );
}

export function Horas({ ordinarias, extra }: { ordinarias: number; extra: number }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      {[["Horas ordinarias", ordinarias, ""], ["Horas extra", extra, "text-sky-300"]].map(([que, min, color]) => (
        <div key={que} className="flex flex-col-reverse"><dt className="text-sm text-neutral-400">{que}</dt><dd className={`text-2xl font-semibold tracking-tight ${color}`}>{duracion(min as number)}</dd></div>
      ))}
    </dl>
  );
}

/** Pregunta al abrir la app si quedó una jornada sin salida. */
function OlvidoSalida({ e, ir, yaMeFui }: { e: Estado; ir: Ir; yaMeFui: () => void }) {
  const p = salidaPendiente(e, YO), hoy = jornadaActual(e, YO).fecha;
  if (!p || !p.vencida || p.enPausa) return null;
  const esHoy = p.fecha === hoy;
  // Cierra el turno de inmediato y enseguida pregunta la hora real.
  const cerrarTurno = () => {
    pedir({ emp: YO, tipo: "correccion", fecha: p.fecha, marca: "salida", min: p.fin, motivo: "Olvidé checar mi salida" });
    yaMeFui();
  };
  return (
    <section className="rounded-2xl border border-amber-300/50 bg-amber-300/10 p-4">
      <div className="flex gap-3">
        <CircleAlert size={24} aria-hidden className="shrink-0 text-amber-300" />
        <div>
          <h2 className="font-semibold text-amber-300">¿Olvidaste checar tu salida?</h2>
          <p className="mt-1 text-sm text-amber-100">{esHoy ? "Tu turno" : `Tu turno del ${fechaLarga(p.fecha).toLowerCase()}`} terminó a las {hora(p.fin)}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => (esHoy ? cerrarTurno() : ir(`dia:${p.fecha}`))}
          className="min-h-11 flex-1 cursor-pointer rounded-xl bg-amber-300 px-4 font-semibold text-neutral-950">{esHoy ? "Ya me fui" : "Decir a qué hora salí"}</button>
        {esHoy && <button type="button" onClick={() => sigoTrabajando(YO)} className="min-h-11 flex-1 cursor-pointer rounded-xl border border-amber-300/50 px-4 font-semibold text-amber-100">Sigo trabajando</button>}
      </div>
    </section>
  );
}
