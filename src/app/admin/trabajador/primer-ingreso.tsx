"use client";

import { useState } from "react";
import { Bell, CircleCheck, Clock, History, MapPin, MessageSquareWarning } from "lucide-react";
import { EMPLEADOS, YO, invitacionVigente, ligarCelular, type Estado } from "@/lib/prototipo/tienda";
import { BORDE, CAMPO, H1, VERDE } from "./piezas";

const DOCUMENTOS = [
  { id: "acuerdo", nombre: "Acuerdo de registro electrónico", resumen: "Tú y la empresa aceptan registrar tu jornada con Xayac: entradas, salidas y descansos.", casilla: "Lo leí y estoy de acuerdo" },
  { id: "aviso", nombre: "Aviso de privacidad", resumen: "Guardamos tu nombre, CURP, horarios y tu ubicación solo en el momento de checar.", casilla: "Lo recibí y lo leí" },
];
const PASOS = 4;

/** Liga el celular al trabajador con el código que le manda RH. */
export function PrimerIngreso({ e, terminar }: { e: Estado; terminar: () => void }) {
  const invitacion = invitacionVigente(e, YO), yo = EMPLEADOS.find((x) => x.id === YO)!;
  const [paso, setPaso] = useState(1);
  const [codigo, setCodigo] = useState(invitacion?.codigo ?? "");
  const [error, setError] = useState("");
  const [aceptados, setAceptados] = useState<string[]>([]);
  const [permisos, setPermisos] = useState<string[]>([]);
  const activar = (p: string) => setPermisos([...permisos, p]);

  return (
    <div className="flex min-h-[600px] flex-col gap-5 px-5 pt-6 pb-10">
      {paso <= PASOS && (
        <div>
          <p className="text-sm text-neutral-400">Paso {paso} de {PASOS}</p>
          <div aria-hidden className="mt-2 grid grid-cols-4 gap-1.5">{[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 rounded-full ${n <= paso ? "bg-emerald-400" : "bg-white/15"}`} />)}</div>
        </div>
      )}

      {paso === 1 && (
        <form onSubmit={(ev) => {
          ev.preventDefault();
          if (codigo === invitacion?.codigo) setPaso(2);
          else setError(invitacion ? "Ese código no es correcto. Revísalo en el mensaje de RH." : "Tu código venció o ya se usó. Pide uno nuevo a RH.");
        }} className="flex flex-1 flex-col gap-5">
          <div><h1 className={H1}>Bienvenido a Xayac</h1><p className="mt-2 text-neutral-300">Aquí vas a registrar tu entrada y tu salida. Escribe el código que te mandó Recursos Humanos.</p></div>
          <label className="flex flex-col gap-2 font-medium">Código de 6 números
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(ev) => { setCodigo(ev.target.value.replace(/\D/g, "")); setError(""); }} className={`${CAMPO} text-center !text-3xl !font-semibold tracking-[0.25em]`} />
          </label>
          {error ? <p role="alert" className="text-sm text-amber-300">{error}</p> : <p className="text-sm text-neutral-400">Viene en el mensaje que te mandó RH. En esta prueba ya está escrito.</p>}
          <button type="submit" disabled={codigo.length !== 6} className={`${VERDE} mt-auto`}>Continuar</button>
        </form>
      )}

      {paso === 2 && (
        <div className="flex flex-1 flex-col gap-5">
          <h1 className={H1}>¿Eres tú?</h1>
          <div className="rounded-2xl border border-white/15 p-5"><p className="text-2xl font-semibold">{yo.nombre}</p><p className="mt-1 text-neutral-300">{yo.puesto}, número {yo.id}</p><p className="text-neutral-400">Empresa Demo, S.A. de C.V.</p></div>
          <p className="text-neutral-300">Este celular quedará ligado a ti. Solo podrás checar desde aquí.</p>
          <div className="mt-auto flex flex-col gap-3">
            <button type="button" onClick={() => setPaso(3)} className={VERDE}>Sí, soy yo</button>
            <button type="button" onClick={() => { setCodigo(""); setError("Pide a RH el código que te corresponde a ti."); setPaso(1); }} className={BORDE}>No soy yo</button>
          </div>
        </div>
      )}

      {paso === 3 && (
        <div className="flex flex-1 flex-col gap-5">
          <h1 className={H1}>Lee y acepta</h1>
          {DOCUMENTOS.map((d) => (
            <section key={d.id} className="rounded-2xl border border-white/15 p-4">
              <h2 className="font-semibold">{d.nombre}</h2>
              <p className="mt-1 text-sm text-neutral-300">{d.resumen}</p>
              <details className="mt-1 text-sm"><summary className="flex min-h-11 cursor-pointer list-none items-center text-emerald-400 underline">Leer completo</summary><p className="pb-3 text-neutral-400">[Aquí va el texto completo, redactado o revisado por un abogado]</p></details>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-white/10 pt-3 font-medium">
                <input type="checkbox" checked={aceptados.includes(d.id)} onChange={() => setAceptados(aceptados.includes(d.id) ? aceptados.filter((x) => x !== d.id) : [...aceptados, d.id])} className="size-6 shrink-0 accent-emerald-400" />{d.casilla}
              </label>
            </section>
          ))}
          <button type="button" disabled={aceptados.length < DOCUMENTOS.length} onClick={() => setPaso(4)} className={`${VERDE} mt-auto`}>Continuar</button>
        </div>
      )}

      {paso === 4 && (
        <div className="flex flex-1 flex-col gap-5">
          <h1 className={H1}>Activa dos permisos</h1>
          {[{ id: "ubicacion", icono: MapPin, titulo: "Ubicación", texto: "Para confirmar que estás en tu lugar de trabajo. Solo al checar." }, { id: "avisos", icono: Bell, titulo: "Notificaciones", texto: "Para recordarte tu salida y avisarte si cambia tu horario." }].map(({ id, icono: Icono, titulo, texto }) => (
            <section key={id} className="flex flex-col gap-3 rounded-2xl border border-white/15 p-4">
              <div className="flex gap-3"><Icono size={24} aria-hidden className="shrink-0 text-emerald-400" /><div><h2 className="font-semibold">{titulo}</h2><p className="text-sm text-neutral-300">{texto}</p></div></div>
              {permisos.includes(id) ? <p role="status" className="flex min-h-12 items-center gap-2 font-semibold text-emerald-400"><CircleCheck size={20} aria-hidden /> Activada</p> : <button type="button" onClick={() => activar(id)} className={BORDE}>Activar</button>}
            </section>
          ))}
          <div className="mt-auto flex flex-col gap-2">
            {!permisos.includes("ubicacion") && <p className="text-center text-sm text-neutral-400">La ubicación es necesaria para checar.</p>}
            <button type="button" disabled={!permisos.includes("ubicacion")} onClick={() => { ligarCelular(YO); setPaso(5); }} className={VERDE}>{permisos.includes("avisos") ? "Terminar" : "Terminar sin notificaciones"}</button>
          </div>
        </div>
      )}

      {paso > PASOS && (
        <div className="flex flex-1 flex-col gap-6">
          <div role="status"><CircleCheck size={64} strokeWidth={1.5} aria-hidden className="mb-3 text-emerald-400" /><h1 className={H1}>Listo, {yo.nombre.split(" ")[0]}</h1><p className="mt-2 text-neutral-300">Este celular ya es tu checador. Así de fácil se usa:</p></div>
          <ul className="flex flex-col gap-5">
            {[{ icono: Clock, texto: "Al llegar, toca Checar entrada. Al irte, Checar salida." }, { icono: MessageSquareWarning, texto: "¿Se te olvidó? Te lo recordamos y puedes corregirlo." }, { icono: History, texto: "En Historial ves tus horas, y en Horario tus turnos." }].map(({ icono: Icono, texto }) => <li key={texto} className="flex gap-4"><Icono size={24} aria-hidden className="shrink-0 text-emerald-400" />{texto}</li>)}
          </ul>
          <button type="button" onClick={terminar} className={`${VERDE} mt-auto`}>Empezar</button>
        </div>
      )}
    </div>
  );
}
