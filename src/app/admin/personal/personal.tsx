"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { Etiqueta, Titulo } from "@/components/ui";
import { celularActivo, docsPorEntregar, useTienda, type Empleado, type Estado } from "@/lib/prototipo/tienda";
import { fechaDe, lunesDe, sumaDias } from "@/lib/prototipo/tiempo";
import { VERDE } from "../celulares/celulares";
import { Alta } from "./alta";
import { Ficha } from "./ficha";

/** Lo que le falta a cada quien para poder trabajar con Xayac. */
export function pendientesDe(e: Estado, x: Empleado) {
  const lunes = lunesDe(fechaDe(e.ahora)), h = e.horarios[x.id], docs = docsPorEntregar(e, x.id).length;
  return [
    !celularActivo(e.accesos[x.id]) && "Sin celular",
    !h[lunes]?.dias && !h[sumaDias(lunes, 7)]?.dias && "Sin horario",
    !x.curp && "Falta CURP",
    docs > 0 && `${docs} ${docs === 1 ? "documento" : "documentos"} por entregar`,
  ].filter(Boolean) as string[];
}

export function Personal() {
  const e = useTienda();
  const [vista, setVista] = useState<"lista" | "alta" | string>("lista");
  const [buscar, setBuscar] = useState("");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [vista]);
  // Tocar "Personal" en el menú estando en una ficha regresa a la lista.
  useEffect(() => {
    const alMenu = (ev: Event) => { if ((ev as CustomEvent<string>).detail === "/admin/personal") setVista("lista"); };
    window.addEventListener("xayac:menu", alMenu);
    return () => window.removeEventListener("xayac:menu", alMenu);
  }, []);
  const lista = e.empleados.filter((x) => `${x.nombre} ${x.id} ${x.puesto}`.toLowerCase().includes(buscar.trim().toLowerCase()));
  if (vista === "alta") return <Alta e={e} salir={(emp) => setVista(emp ?? "lista")} />;
  if (e.empleados.some((x) => x.id === vista)) return <Ficha key={vista} e={e} emp={vista} volver={() => setVista("lista")} />;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <Titulo descripcion="Alta, datos y expediente de cada persona. Prueba con datos inventados.">Personal</Titulo>
        <button type="button" onClick={() => setVista("alta")} className={`${VERDE} mb-6 flex items-center gap-2`}><Plus size={18} aria-hidden /> Dar de alta</button>
      </div>
      <input aria-label="Buscar persona" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar por nombre, número o puesto" className="mb-4 min-h-11 w-full rounded-lg border border-white/15 bg-transparent px-3 text-base md:max-w-md" />
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {lista.map((x) => {
          const p = pendientesDe(e, x);
          return (
            <li key={x.id}>
              <button type="button" onClick={() => setVista(x.id)} className="flex w-full cursor-pointer flex-wrap items-center gap-x-6 gap-y-2 p-4 text-left hover:bg-white/[0.04]">
                <span className="min-w-44 flex-1"><span className="block font-semibold">{x.nombre}</span><span className="block text-sm text-neutral-400">{x.puesto}, {x.id}</span></span>
                <span className="flex flex-wrap gap-2">{p.length ? p.map((t) => <Etiqueta key={t} color={t === "Sin celular" || t === "Sin horario" ? "rojo" : "ambar"}>{t}</Etiqueta>) : <Etiqueta color="verde">Completo</Etiqueta>}</span>
                <ChevronRight size={18} aria-hidden className="ml-auto text-neutral-500" />
              </button>
            </li>
          );
        })}
        {lista.length === 0 && <li className="p-6 text-center text-sm text-neutral-400">Nadie coincide con esa búsqueda.</li>}
      </ul>
    </>
  );
}
