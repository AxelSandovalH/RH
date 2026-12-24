"use client";

import { useEffect } from "react";
import { ChevronLeft } from "lucide-react";
import { Etiqueta } from "@/components/ui";
import { leerAviso, verNotificaciones, type Estado } from "@/lib/prototipo/tienda";
import { momento } from "@/lib/prototipo/tiempo";
import { H1, type Ir } from "./piezas";

export function Avisos({ e, ir }: { e: Estado; ir: Ir }) {
  useEffect(() => {
    verNotificaciones(e.yo);
  }, [e.yo]);
  const avisos = e.avisos.filter((a) => !a.retirado).sort((a, b) => b.creado - a.creado);
  const notis = e.notificaciones.filter((n) => n.emp === e.yo).sort((a, b) => b.t - a.t || b.id - a.id).slice(0, 20);
  return (
    <>
      <button type="button" onClick={() => ir("hoy")} className="flex min-h-11 cursor-pointer items-center gap-2 self-start text-neutral-300"><ChevronLeft size={20} aria-hidden /> Hoy</button>
      <h1 className={H1}>Avisos</h1>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">De la empresa</h2>
        {avisos.map((a) => (
          <article key={a.id} className="rounded-2xl border border-white/10 p-4">
            <div className="flex items-start justify-between gap-3"><h3 className="min-w-0 font-semibold break-words">{a.titulo}</h3>{a.importante && <Etiqueta color="azul">Importante</Etiqueta>}</div>
            <p className="mt-1 text-sm break-words text-neutral-300">{a.texto}</p>
            <div className="mt-2 flex min-h-11 items-center justify-between gap-3 text-sm text-neutral-400">
              {momento(a.creado)}
              {a.leidos.includes(e.yo) ? <span>Leído</span> : <button type="button" onClick={() => leerAviso(e.yo, a.id)} className="min-h-11 cursor-pointer rounded-xl bg-sky-300 px-4 font-semibold text-neutral-950">Enterado</button>}
            </div>
          </article>
        ))}
        {avisos.length === 0 && <p className="text-neutral-400">No hay avisos.</p>}
      </section>
      <section>
        <h2 className="mb-1 font-semibold">Notificaciones</h2>
        <ul className="divide-y divide-white/10">
          {notis.map((n) => <li key={n.id}><button type="button" onClick={() => ir(n.ir)} className="w-full cursor-pointer py-3 text-left"><span className="block">{n.texto}</span><span className="block text-sm text-neutral-400">{momento(n.t)}</span></button></li>)}
          {notis.length === 0 && <li className="py-3 text-neutral-400">Aún no tienes notificaciones.</li>}
        </ul>
      </section>
    </>
  );
}
