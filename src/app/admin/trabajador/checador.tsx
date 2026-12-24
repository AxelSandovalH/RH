"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CloudOff, MapPin, MapPinOff, Moon, ScanFace } from "lucide-react";
import { TEXTO_MARCA, cambiarSalidaPedida, checar, enJornada, esNocturno, jornadaActual, turnoDe, resumenDia, type Estado, type Peticion, type TipoMarca, YO } from "@/lib/prototipo/tienda";
import { aCampo, deCampo, duracion, hora } from "@/lib/prototipo/tiempo";
import { BORDE, CAMPO, Hoja, VERDE } from "./piezas";

const VERBO: Record<TipoMarca, string> = { entrada: "Checar entrada", ini_descanso: "Iniciar descanso", fin_descanso: "Terminar descanso", salida: "Checar salida" };

/** Estado del turno y los botones que tocan según el momento. */
export function Checador({ e, ajustar, setAjustar }: { e: Estado; ajustar: boolean; setAjustar: (v: boolean) => void }) {
  const [accion, setAccion] = useState<TipoMarca | null>(null);
  const { fecha: hoy, min: ahora } = jornadaActual(e, YO), r = resumenDia(e, YO, hoy), { entrada, salida, descansos } = r.j;
  const enDescanso = descansos.at(-1)?.fin === undefined ? descansos.at(-1) : undefined;
  const sinEnviar = r.j.marcas.some((m) => m.sinEnviar);
  const revisar = r.j.marcas.some((m) => m.estado === "por_revisar");

  // La salida que puso con "Ya me fui" y que RH todavía no revisa.
  const pedida = e.peticiones.find((p) => p.tipo === "correccion" && p.estado === "pendiente" && p.marcaId !== undefined && p.marcaId === salida?.id);

  const caja = "flex flex-col gap-4 rounded-2xl p-5";
  const grande = "min-h-16 cursor-pointer rounded-2xl px-4 text-lg font-semibold";
  const horario = r.turno ? `${hora(r.turno.ini)} a ${hora(r.turno.fin)}` : "Hoy no tienes turno";
  const datos = (
    <dl className="grid grid-cols-3 gap-3 border-t border-current/25 pt-3">
      {[["Entrada", entrada ? hora(entrada.min) : "—"], ["Descanso", descansos.length ? duracion(descansos.reduce((t, d) => t + (d.fin ?? ahora) - d.ini, 0)) : "—"], ["Salida", salida ? hora(salida.min) : "—"]].map(([que, valor]) => (
        <div key={que}><dt className="text-sm">{que}</dt><dd className="font-semibold">{valor}</dd></div>
      ))}
    </dl>
  );

  return (
    <>
      {!entrada && (
        <section className={`${caja} border border-white/10 bg-white/[0.03]`}>
          <div>
            <h2 className="text-sm text-neutral-400">Tu turno de hoy</h2>
            <p className="text-2xl font-semibold tracking-tight">{horario}</p>
            {r.turno && <p className="mt-1 text-sm text-neutral-400">{r.turno.lugar}</p>}
            {esNocturno(r.turno) && <p className="mt-1 flex items-center gap-2 text-sm text-indigo-300"><Moon size={16} aria-hidden /> Turno nocturno, termina al día siguiente</p>}
          </div>
          <button type="button" onClick={() => setAccion("entrada")} className={`${grande} bg-emerald-400 text-neutral-950`}>Checar entrada</button>
        </section>
      )}

      {entrada && !salida && (
        <section className={`${caja} ${enDescanso ? "bg-sky-300" : "bg-emerald-400"} text-[#04130c]`}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{enDescanso ? "Estás en descanso" : "Estás en turno"}</h2>
            <p className="text-sm">{r.turno ? `Hasta las ${hora(r.turno.fin)}` : "Sin turno asignado"}</p>
          </div>
          <div>
            <p className="text-5xl font-semibold tracking-tighter tabular-nums">{duracion(enDescanso ? ahora - enDescanso.ini : r.trabajado)}</p>
            <p className="mt-1 text-sm">{enDescanso ? `de descanso, desde las ${hora(enDescanso.ini)}` : "trabajados hoy"}</p>
          </div>
          {datos}
          {enDescanso ? (
            <button type="button" onClick={() => setAccion("fin_descanso")} className={`${grande} bg-[#04130c] text-sky-200`}>Terminar descanso</button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setAccion("ini_descanso")} className={`${grande} border-2 border-[#04130c]/50 !text-base`}>Iniciar descanso</button>
              <button type="button" onClick={() => setAccion("salida")} className={`${grande} bg-[#04130c] !text-base text-emerald-300`}>Checar salida</button>
            </div>
          )}
        </section>
      )}

      {entrada && salida && (
        <section className={`${caja} border border-emerald-400/40 bg-emerald-400/10`}>
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-emerald-300"><CircleCheck size={20} aria-hidden /> Terminaste por hoy</h2>
            <p className="mt-2 text-4xl font-semibold tracking-tight">{duracion(r.trabajado)}</p>
            {r.extra > 0 && <p className="text-sm text-sky-300">Incluye {duracion(r.extra)} extra</p>}
          </div>
          {datos}
          {pedida && salida && (
            <div className="border-t border-white/15 pt-4">
              <p className="text-sm text-neutral-300">{salida.min === r.turno?.fin ? `Pusimos tu salida a las ${hora(salida.min)}, cuando termina tu turno.` : `Tu salida quedó a las ${hora(salida.min)}.`} RH la va a revisar.</p>
              <button type="button" onClick={() => setAjustar(true)} className={`${BORDE} mt-3 w-full`}>Salí a otra hora</button>
            </div>
          )}
        </section>
      )}

      {sinEnviar && <p className="flex items-center gap-2 text-sm text-amber-300"><CloudOff size={18} aria-hidden className="shrink-0" /> Guardado en tu celular. Se envía solo cuando vuelva el internet.</p>}
      {revisar && !pedida && <p className="flex items-center gap-2 text-sm text-amber-300"><MapPin size={18} aria-hidden className="shrink-0" /> Una checada de hoy está por revisar en RH.</p>}

      {accion && <Confirmar e={e} tipo={accion} cerrar={() => setAccion(null)} />}
      {ajustar && pedida && entrada && <OtraHora p={pedida} entrada={entrada.min} ahora={ahora} e={e} cerrar={() => setAjustar(false)} />}
    </>
  );
}

function OtraHora({ e, p, entrada, ahora, cerrar }: { e: Estado; p: Peticion; entrada: number; ahora: number; cerrar: () => void }) {
  const [cuando, setCuando] = useState(aCampo(p.min!));
  const [motivo, setMotivo] = useState(p.motivo);
  const min = cuando ? enJornada(e, YO, p.fecha, deCampo(cuando)) : NaN, malo = !(min > entrada && min <= ahora);
  return (
    <Hoja titulo="¿A qué hora saliste?" cerrar={cerrar}>
      <form onSubmit={(ev) => { ev.preventDefault(); cambiarSalidaPedida(p.id, min, motivo.trim()); cerrar(); }} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 font-medium">Hora de salida
          <input type="time" required value={cuando} onChange={(ev) => setCuando(ev.target.value)} className={CAMPO} />
        </label>
        {malo && <p role="alert" className="text-sm text-amber-300">Debe ser después de tu entrada ({hora(entrada)}) y no más tarde que ahora.</p>}
        <label className="flex flex-col gap-2 font-medium">¿Qué pasó?
          <input required value={motivo} onChange={(ev) => setMotivo(ev.target.value)} className={CAMPO} />
        </label>
        <button type="submit" disabled={malo || !motivo.trim()} className={VERDE}>Guardar</button>
      </form>
    </Hoja>
  );
}

function Confirmar({ e, tipo, cerrar }: { e: Estado; tipo: TipoMarca; cerrar: () => void }) {
  const [paso, setPaso] = useState<"confirmar" | "rostro" | "listo">("confirmar");
  const [motivo, setMotivo] = useState("");
  const [{ fecha, min }] = useState(() => jornadaActual(e, YO));
  const turno = turnoDe(e, YO, fecha), lugar = turno?.lugar ?? "Plaza Demo";
  const enZona = e.ubicacion === "en_zona";

  // En la app real aquí se abre la cámara; la prueba sólo simula el tiempo de espera.
  useEffect(() => {
    if (paso !== "rostro") return;
    const t = setTimeout(() => { checar(YO, tipo, motivo); setPaso("listo"); }, 1100);
    return () => clearTimeout(t);
  }, [paso, tipo, motivo]);

  if (paso === "rostro") {
    return (
      <Hoja titulo="Mira a la cámara">
        <div className="flex flex-col items-center gap-4 py-6">
          <div className="flex size-44 items-center justify-center rounded-full border-4 border-emerald-400 motion-safe:animate-pulse"><ScanFace size={88} strokeWidth={1.25} aria-hidden className="text-emerald-400" /></div>
          <p role="status" className="text-neutral-300">Confirmando que eres tú…</p>
          <p className="text-sm text-neutral-400">Simulado: la prueba no usa tu cámara</p>
        </div>
      </Hoja>
    );
  }
  if (paso === "listo") {
    return (
      <Hoja titulo={`${TEXTO_MARCA[tipo]} registrada`.replace(/(descanso) registrada/, "$1 registrado")} cerrar={cerrar}>
        <div role="status" className="flex flex-col items-center gap-2 py-4 text-center">
          <CircleCheck size={72} strokeWidth={1.5} aria-hidden className={enZona ? "text-emerald-400" : "text-amber-300"} />
          <p className="text-5xl font-semibold tracking-tighter">{hora(min)}</p>
          <p className="text-neutral-300">{enZona ? lugar : "Quedó por revisar. RH te avisará."}</p>
          {!e.internet && <p className="text-sm text-amber-300">Sin internet: guardada en tu celular con esta hora.</p>}
        </div>
        <button type="button" onClick={cerrar} className={VERDE}>Listo</button>
      </Hoja>
    );
  }
  return (
    <Hoja titulo={VERBO[tipo]} cerrar={cerrar}>
      <p className="text-5xl font-semibold tracking-tighter">{hora(min)}</p>
      {tipo === "salida" && turno && min < turno.fin && <p className="text-amber-300">Te faltan {duracion(turno.fin - min)} para terminar tu turno.</p>}
      {enZona ? (
        <p className="flex items-center gap-2 text-emerald-300"><MapPin size={20} aria-hidden /> Estás en {lugar}</p>
      ) : (
        <>
          <div className="flex gap-3 rounded-xl border border-amber-300/40 bg-amber-300/10 p-4">
            <MapPinOff size={22} aria-hidden className="mt-0.5 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-300">{e.ubicacion === "fuera" ? `Estás a 300 m de ${lugar}` : "No encontramos tu ubicación"}</p>
              <p className="text-sm text-amber-100">{e.ubicacion === "fuera" ? "Acércate, o registra de todos modos y RH la revisa." : "Activa la ubicación del celular, o registra de todos modos y RH la revisa."}</p>
            </div>
          </div>
          <label className="flex flex-col gap-2 font-medium">¿Por qué checas desde aquí?
            <input value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Ej. Entré por el estacionamiento" className={CAMPO} />
          </label>
        </>
      )}
      <button type="button" disabled={!enZona && !motivo.trim()} onClick={() => setPaso("rostro")} className={`${VERDE} min-h-14 text-lg`}>{enZona ? "Confirmar con mi rostro" : "Registrar para revisión"}</button>
      <button type="button" onClick={cerrar} className={BORDE}>Cancelar</button>
    </Hoja>
  );
}
