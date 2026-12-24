"use client";

import { useState } from "react";
import { Etiqueta } from "@/components/ui";
import { activos, celularActivo, invitacionVigente, invitar, nombreDe, quitarCelular, useTienda, type Estado } from "@/lib/prototipo/tienda";
import { momento } from "@/lib/prototipo/tiempo";

export const BOTON = "min-h-11 cursor-pointer rounded-lg px-4 text-sm";
export const VERDE = `${BOTON} bg-emerald-400 font-semibold text-neutral-950 hover:bg-emerald-300`;
export const BORDE = `${BOTON} border border-white/15 hover:bg-white/5`;

export function Celulares() {
  const e = useTienda();
  const [ver, setVer] = useState<"todos" | "faltan">("todos");
  const [abierto, setAbierto] = useState<string | null>(null);
  const faltan = activos(e).filter((x) => !celularActivo(e.accesos[x.id])), lista = ver === "faltan" ? faltan : activos(e);
  return (
    <>
      <div className="mb-4 flex gap-2">
        {([["todos", `Todos (${activos(e).length})`], ["faltan", `Sin celular (${faltan.length})`]] as const).map(([v, t]) => (
          <button key={v} type="button" aria-pressed={ver === v} onClick={() => setVer(v)} className={`min-h-11 cursor-pointer rounded-lg px-4 text-sm font-medium ${ver === v ? "bg-emerald-400/10 text-emerald-400" : "text-neutral-400 hover:bg-white/5"}`}>{t}</button>
        ))}
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {lista.map((x) => <Persona key={x.id} e={e} emp={x.id} abierto={abierto === x.id} abrir={(si) => setAbierto(si ? x.id : null)} />)}
        {lista.length === 0 && <li className="p-6 text-center text-sm text-neutral-400">Todos tienen su celular ligado.</li>}
      </ul>
    </>
  );
}

function Persona({ e, emp, abierto, abrir }: { e: Estado; emp: string; abierto: boolean; abrir: (si: boolean) => void }) {
  const a = e.accesos[emp], actual = celularActivo(a), invitacion = invitacionVigente(e, emp), anteriores = a.celulares.filter((c) => c.hasta).reverse();
  const [quitando, setQuitando] = useState(false);
  const agregar = () => { if (!invitacion) invitar(emp); abrir(true); };
  return (
    <li className="p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-40 flex-1"><h2 className="font-semibold">{nombreDe(emp)}</h2><p className="text-sm text-neutral-400">Número {emp}</p></div>
        <div className="min-w-52 flex-1 text-sm">
          {actual ? <><p>{actual.nombre}</p><p className="text-neutral-400">Ligado el {momento(actual.desde)}</p></> : <p className="text-neutral-400">{anteriores.length ? "Se quitó su celular" : "Nunca ha entrado"}</p>}
          {a.documentos !== undefined && <p className="text-neutral-400">Documentos aceptados el {momento(a.documentos)}</p>}
        </div>
        <div className="flex w-32 flex-col items-start gap-1">
          {actual ? <Etiqueta color="verde">Ligado</Etiqueta> : !invitacion && <Etiqueta color="rojo">Sin celular</Etiqueta>}
          {invitacion && <Etiqueta color="ambar">Código activo</Etiqueta>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => (abierto ? abrir(false) : agregar())} className={actual || invitacion ? BORDE : VERDE}>{abierto ? "Cerrar" : invitacion ? "Ver código" : actual ? "Agregar nuevo celular" : "Agregar celular"}</button>
          {actual && !quitando && <button type="button" onClick={() => setQuitando(true)} className={`${BOTON} text-red-400 hover:bg-white/5`}>Quitar</button>}
        </div>
      </div>

      {quitando && actual && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm">
          <p className="min-w-60 flex-1">{nombreDe(emp)} ya no podrá checar hasta que ligue otro celular. Úsalo si lo perdió o se lo robaron.</p>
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
    </li>
  );
}

export function Codigo({ emp, codigo, vence, cambio }: { emp: string; codigo: string; vence: number; cambio: boolean }) {
  const [estado, setEstado] = useState("");
  const mensaje = `Hola ${nombreDe(emp).split(" ")[0]}, para registrar tu entrada y salida abre xayac.com en tu celular y escribe este código: ${codigo}. Vence el ${momento(vence)} No lo compartas.`;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(mensaje); setEstado("Mensaje copiado. Pégalo en WhatsApp."); } catch { setEstado("No se pudo copiar. Selecciona el texto y cópialo."); }
  };
  return (
    <div className="mt-4 grid gap-5 rounded-xl border border-emerald-400/40 bg-emerald-400/5 p-5 md:grid-cols-[auto_minmax(0,1fr)]">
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
