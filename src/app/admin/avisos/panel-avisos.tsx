"use client";

import { useState } from "react";
import { Etiqueta, Tarjeta, Vacio } from "@/components/ui";
import { activos, areaDe, nombreDe, publicarAviso, retirarAviso, useTienda } from "@/lib/prototipo/tienda";
import { momento } from "@/lib/prototipo/tiempo";

export function PanelAvisos() {
  const e = useTienda();
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [importante, setImportante] = useState(false);
  const [para, setPara] = useState("");
  const [listo, setListo] = useState(false);
  const campo = "rounded-lg border border-white/15 bg-transparent px-3 py-2.5 text-base text-neutral-100";
  const avisos = [...e.avisos].sort((a, b) => b.creado - a.creado);
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Tarjeta>
        <h2 className="mb-4 text-lg font-semibold">Nuevo aviso</h2>
        <form onSubmit={(ev) => { ev.preventDefault(); publicarAviso(titulo.trim(), texto.trim(), importante, para); setTitulo(""); setTexto(""); setImportante(false); setListo(true); }} className="flex flex-col gap-4 text-sm">
          <label className="flex flex-col gap-1 text-neutral-400">Título
            <input required maxLength={60} value={titulo} onChange={(ev) => { setTitulo(ev.target.value); setListo(false); }} placeholder="Ej. El lunes no se trabaja" className={campo} />
          </label>
          <label className="flex flex-col gap-1 text-neutral-400">Mensaje
            <textarea required maxLength={280} rows={4} value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder="Corto y claro: qué pasa, cuándo y qué hay que hacer" className={campo} />
            <span className="self-end">{texto.length} de 280</span>
          </label>
          <label className="flex flex-col gap-1 text-neutral-400">Para
            <select value={para} onChange={(ev) => setPara(ev.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-base text-neutral-100"><option value="">Toda la empresa</option>{e.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={importante} onChange={(ev) => setImportante(ev.target.checked)} className="mt-0.5 size-5 accent-emerald-400" />
            <span><span className="block font-medium">Importante</span><span className="text-neutral-400">Sale primero y manda notificación al celular.</span></span>
          </label>
          <button type="submit" disabled={!titulo.trim() || !texto.trim()} className="min-h-11 cursor-pointer rounded-lg bg-emerald-400 px-5 font-semibold text-neutral-950 hover:bg-emerald-300 disabled:cursor-default disabled:opacity-40">Publicar a {activos(e).filter((x) => !para || x.area === para).length} personas</button>
          {listo && <p role="status" className="text-emerald-400">Aviso publicado.</p>}
        </form>
      </Tarjeta>
      <ul className="flex flex-col gap-3">
        {avisos.map((a) => {
          const equipo = activos(e).filter((x) => !a.area || x.area === a.area), faltan = equipo.filter((x) => !a.leidos.includes(x.id));
          return (
            <li key={a.id} className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 ${a.retirado ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="min-w-0 font-semibold break-words">{a.titulo}</h2>
                {a.importante && <Etiqueta color="azul">Importante</Etiqueta>}
                {a.area && <Etiqueta>{areaDe(e, a.area)}</Etiqueta>}
                {a.retirado && <Etiqueta>Retirado</Etiqueta>}
              </div>
              <p className="mt-1 text-sm break-words text-neutral-300">{a.texto}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-400">
                <p>{momento(a.creado)}</p>
                {!a.retirado && <button type="button" onClick={() => retirarAviso(a.id)} className="min-h-11 cursor-pointer hover:text-white">Retirar</button>}
              </div>
              <details className="border-t border-white/10 pt-3 text-sm">
                <summary className="cursor-pointer">Enterados: {equipo.length - faltan.length} de {equipo.length}</summary>
                <p className="mt-2 text-neutral-400">{faltan.length ? `Faltan: ${faltan.map((x) => nombreDe(x.id)).join(", ")}` : "Ya todos lo confirmaron."}</p>
              </details>
            </li>
          );
        })}
        {avisos.length === 0 && <Vacio>Aún no hay avisos</Vacio>}
      </ul>
    </div>
  );
}
