"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CalendarClock, CalendarDays, Clock, FlaskConical, UserRound, UsersRound, X } from "lucide-react";
import { avisosDe, empleadoDe, useTienda, verIngreso, verNotificaciones, type Destino, type Estado } from "@/lib/prototipo/tienda";
import { MiEquipo } from "../encargado/mi-equipo";
import { Avisos } from "./avisos";
import { Controles } from "./controles";
import { DetalleDia, Historial } from "./historial";
import { PrimerIngreso } from "./primer-ingreso";
import { Horario } from "./horario";
import { Hoy } from "./hoy";
import { MisDocumentos } from "./mis-documentos";
import { MisDatos } from "./mis-datos";
import { Hoja } from "./piezas";

type Pantalla = Destino | "historial" | "datos";

const SECCIONES = [
  { id: "hoy", texto: "Hoy", icono: Clock },
  { id: "historial", texto: "Historial", icono: CalendarDays },
  { id: "horario", texto: "Horario", icono: CalendarClock },
  { id: "equipo", texto: "Equipo", icono: UsersRound },
  { id: "datos", texto: "Mis datos", icono: UserRound },
] as const;

/** `salida`: enlace para volver al panel de RH mientras es prototipo. */
export function VistaTrabajador({ salida }: { salida?: React.ReactNode }) {
  const e = useTienda();
  return <App key={e.yo} e={e} salida={salida} />; // cada trabajador empieza de cero
}

/** También la usa la vista del encargado: si la persona lo es, aparece la pestaña "Equipo". */
export function App({ e, salida, inicio = "hoy" }: { e: Estado; salida?: React.ReactNode; inicio?: Pantalla }) {
  const [pantalla, setPantalla] = useState<Pantalla>(inicio);
  const [controles, setControles] = useState(false);

  // Cada pantalla empieza desde arriba.
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    raiz.current?.parentElement?.scrollTo(0, 0);
  }, [pantalla, e.ingreso]);

  const secciones = SECCIONES.filter((s) => s.id !== "equipo" || empleadoDe(e, e.yo).encargado);
  const mias = e.notificaciones.filter((n) => n.emp === e.yo && !n.vista);
  const nueva = mias.at(-1);
  const sinLeer = mias.length + avisosDe(e, e.yo).filter((a) => !a.leidos.includes(e.yo)).length;
  const abrir = (d: Pantalla) => { verNotificaciones(e.yo); setPantalla(d); };
  const seccion = pantalla.startsWith("dia:") ? "historial" : pantalla === "avisos" ? "hoy" : pantalla === "documentos" ? "datos" : pantalla;

  return (
    <div ref={raiz} className="mx-auto max-w-lg">
      <header className="flex min-h-11 items-center gap-1 px-4 pt-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="mr-auto h-5 w-auto" />
        {salida}
        {salida && <button type="button" onClick={() => setControles(true)} aria-label="Controles de prueba" className="flex size-11 cursor-pointer items-center justify-center text-amber-300 md:hidden"><FlaskConical size={22} aria-hidden /></button>}
        {!e.ingreso && <button type="button" onClick={() => setPantalla("avisos")} aria-label={`Avisos, ${sinLeer} sin leer`} className="relative -mr-2 flex size-11 cursor-pointer items-center justify-center">
          <Bell size={24} aria-hidden />
          {sinLeer > 0 && <span aria-hidden className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-300 px-1 text-xs font-semibold text-neutral-950">{sinLeer}</span>}
        </button>}
      </header>

      {e.ingreso ? <PrimerIngreso e={e} terminar={() => { verIngreso(false); setPantalla("hoy"); }} /> : (<>
      <div className="flex flex-col gap-5 px-4 pt-4 pb-32">
        {pantalla === "hoy" && <Hoy e={e} ir={setPantalla} />}
        {pantalla === "historial" && <Historial e={e} ir={setPantalla} />}
        {pantalla === "horario" && <Horario e={e} />}
        {pantalla === "avisos" && <Avisos e={e} ir={setPantalla} />}
        {pantalla === "equipo" && <MiEquipo e={e} compacto />}
        {pantalla === "datos" && <MisDatos e={e} ir={setPantalla} />}
        {pantalla === "documentos" && <MisDocumentos e={e} ir={setPantalla} />}
        {pantalla.startsWith("dia:") && <DetalleDia key={pantalla} e={e} fecha={pantalla.slice(4)} ir={setPantalla} />}
      </div>

      {nueva && pantalla !== "avisos" && (
        <div role="status" className="fixed inset-x-3 top-16 z-10 flex items-start gap-3 rounded-2xl border border-white/20 bg-[#262626] p-3 shadow-xl">
          <button type="button" onClick={() => abrir(nueva.ir)} className="min-w-0 flex-1 cursor-pointer text-left">
            <span className="block text-sm text-neutral-400">Notificación de Xayac{mias.length > 1 && ` (${mias.length})`}</span>
            <span className="block">{nueva.texto}</span>
          </button>
          <button type="button" onClick={() => verNotificaciones(e.yo)} aria-label="Descartar notificación" className="-m-1 flex size-11 shrink-0 cursor-pointer items-center justify-center text-neutral-400"><X size={20} aria-hidden /></button>
        </div>
      )}

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-[#0b0b0b]">
        <div className={`mx-auto grid max-w-lg px-2 pt-2 pb-4 ${secciones.length > 4 ? "grid-cols-5" : "grid-cols-4"}`}>
          {secciones.map(({ id, texto, icono: Icono }) => (
            <button key={id} type="button" onClick={() => setPantalla(id)} aria-current={seccion === id ? "page" : undefined}
              className={`flex cursor-pointer flex-col items-center gap-1 py-2 text-sm ${seccion === id ? "font-semibold text-emerald-400" : "text-neutral-400"}`}>
              <Icono size={24} aria-hidden /> {texto}
            </button>
          ))}
        </div>
      </nav>
      </>)}

      {controles && <Hoja titulo="Prueba" cerrar={() => setControles(false)}><Controles alUsar={() => setControles(false)} /></Hoja>}
    </div>
  );
}
