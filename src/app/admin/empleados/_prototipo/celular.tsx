"use client";

import { useState } from "react";
import { Etiqueta } from "@/components/ui";
import { celularActivo, empleadoDe, invitacionVigente, invitar, nombreDe, quitarCelular, type Estado } from "@/lib/prototipo/tienda";
import { momento } from "@/lib/prototipo/tiempo";

export const BOTON = "min-h-11 cursor-pointer rounded-lg px-4 text-sm";
export const VERDE = `${BOTON} bg-emerald-400 font-semibold text-neutral-950 hover:bg-emerald-300`;
export const BORDE = `${BOTON} border border-white/15 hover:bg-white/5`;

/** El celular con el que checa: ligar, cambiar o quitar. */
export function Celular({ e, emp }: { e: Estado; emp: string }) {
  const a = e.accesos[emp], actual = celularActivo(a), invitacion = invitacionVigente(e, emp), anteriores = a.celulares.filter((c) => c.hasta).reverse();
  const [abierto, setAbierto] = useState(false), [quitando, setQuitando] = useState(false);
  const baja = !!empleadoDe(e, emp).baja;
  return (
    <>
      <div>
        <div className="flex min-h-11 items-center justify-between gap-3"><h2 className="text-lg font-semibold">Celular</h2>{invitacion ? <Etiqueta color="ambar">Código activo</Etiqueta> : actual ? <Etiqueta color="verde">Ligado</Etiqueta> : <Etiqueta color="rojo">Sin celular</Etiqueta>}</div>
        <p className="mt-2 text-sm text-neutral-400">{actual ? `${actual.nombre}, ligado el ${momento(actual.desde)}` : anteriores.length ? "Se quitó su celular" : "Todavía no liga ninguno"}</p>
      </div>
      {!baja && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { if (!invitacion) invitar(emp); setAbierto(!abierto || !invitacion); }} className={actual || invitacion ? BORDE : VERDE}>{abierto && invitacion ? "Ocultar código" : invitacion ? "Ver código" : actual ? "Cambiar celular" : "Agregar celular"}</button>
          {actual && !quitando && <button type="button" onClick={() => setQuitando(true)} className={`${BOTON} text-red-400 hover:bg-white/5`}>Quitar</button>}
        </div>
      )}
      {quitando && actual && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm">
          <p className="min-w-52 flex-1">Ya no podrá checar hasta que ligue otro celular. Úsalo si lo perdió o se lo robaron.</p>
          <button type="button" onClick={() => { quitarCelular(emp); setQuitando(false); }} className={`${BOTON} bg-red-400 font-semibold text-neutral-950`}>Sí, quitar</button>
          <button type="button" onClick={() => setQuitando(false)} className={BORDE}>Cancelar</button>
        </div>
      )}
      {abierto && invitacion && <Codigo emp={emp} codigo={invitacion.codigo} vence={invitacion.vence} cambio={!!actual} />}
      {anteriores.length > 0 && (
        <details className="mt-3 text-sm text-neutral-400">
          <summary className="min-h-8 cursor-pointer">Celulares anteriores ({anteriores.length})</summary>
          <ul className="mt-1">{anteriores.map((c) => <li key={c.desde}>{c.nombre}, del {momento(c.desde)} al {momento(c.hasta!)}</li>)}</ul>
        </details>
      )}
    </>
  );
}

export function Codigo({ emp, codigo, vence, cambio }: { emp: string; codigo: string; vence: number; cambio: boolean }) {
  const [estado, setEstado] = useState("");
  const mensaje = `Hola ${nombreDe(emp).split(" ")[0]}, para registrar tu entrada y salida abre xayac.com en tu celular y escribe este código: ${codigo}. Vence el ${momento(vence)} No lo compartas.`;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(mensaje); setEstado("Mensaje copiado. Pégalo en WhatsApp."); } catch { setEstado("No se pudo copiar. Selecciona el texto y cópialo."); }
  };
  return (
    <div className="mt-4 grid gap-5 rounded-xl border border-emerald-400/40 bg-emerald-400/5 p-5 xl:grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)]">
      <div>
        <p className="text-sm text-neutral-300">Código para {nombreDe(emp).split(" ")[0]}</p>
        <p className="text-4xl font-semibold tracking-widest tabular-nums">{codigo}</p>
        <p className="mt-1 text-sm text-neutral-400">Sirve una vez, hasta el {momento(vence)}</p>
      </div>
      <div className="text-sm">
        <p className="rounded-lg bg-white/[0.06] p-3 break-words">{mensaje}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={copiar} className={VERDE}>Copiar mensaje</button>
          <button type="button" onClick={() => { invitar(emp); setEstado("Código nuevo. El anterior ya no sirve."); }} className={BORDE}>Generar otro</button>
        </div>
        {estado && <p role="status" className="mt-2 text-emerald-400">{estado}</p>}
        {cambio && <p className="mt-3 text-neutral-400">Su celular actual sigue funcionando hasta que ligue el nuevo.</p>}
      </div>
    </div>
  );
}
