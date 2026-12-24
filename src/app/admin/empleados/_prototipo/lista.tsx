"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { Etiqueta, Titulo } from "@/components/ui";
import { areaDe, celularActivo, docsPorEntregar, fichaPorAbrir, pedirFicha, useTienda, type Empleado, type Estado } from "@/lib/prototipo/tienda";
import { fechaDe, lunesDe, plano, sumaDias } from "@/lib/prototipo/tiempo";
import { VERDE } from "./celular";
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

export function Lista() {
  const e = useTienda();
  const [vista, setVista] = useState<"lista" | "alta" | string>(() => fichaPorAbrir() ?? "lista");
  const [buscar, setBuscar] = useState("");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [vista]);
  useEffect(() => pedirFicha(null), []);
  // Tocar "Empleados" en el menú estando en una ficha regresa a la lista.
  useEffect(() => {
    const alMenu = (ev: Event) => { if ((ev as CustomEvent<string>).detail === "/admin/empleados") setVista("lista"); };
    window.addEventListener("xayac:menu", alMenu);
    return () => window.removeEventListener("xayac:menu", alMenu);
  }, []);
  const [limite, setLimite] = useState(50); // de 50 en 50, para empresas grandes
  const [ver, setVer] = useState<"activos" | "celular" | "bajas" | "todos">("activos");
  const lista = e.empleados.filter((x) => (ver === "todos" || (ver === "bajas") === !!x.baja) && (ver !== "celular" || !celularActivo(e.accesos[x.id])) && plano(`${x.nombre} ${x.id} ${x.puesto} ${x.servicio} ${areaDe(e, x.area)}`).includes(plano(buscar.trim())));
  if (vista === "alta") return <Alta e={e} salir={(emp) => setVista(emp ?? "lista")} />;
  if (e.empleados.some((x) => x.id === vista)) return <Ficha key={vista} e={e} emp={vista} volver={() => setVista("lista")} />;
  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <Titulo descripcion="Toca a una persona para ver su ficha. Prueba con datos inventados.">Empleados</Titulo>
        <button type="button" onClick={() => setVista("alta")} className={`${VERDE} mb-6 flex items-center gap-2`}><Plus size={18} aria-hidden /> Nuevo empleado</button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
      <input aria-label="Buscar persona" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar por nombre, número o área" className="min-h-11 min-w-56 flex-1 rounded-lg border border-white/15 bg-transparent px-3 text-base md:max-w-md" />
      <select aria-label="Mostrar" value={ver} onChange={(ev) => setVer(ev.target.value as typeof ver)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-sm"><option value="activos">Activos</option><option value="celular">Sin celular</option><option value="bajas">Bajas</option><option value="todos">Todos</option></select>
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
        {lista.slice(0, limite).map((x) => {
          const p = pendientesDe(e, x);
          return (
            <li key={x.id}>
              <button type="button" onClick={() => setVista(x.id)} className="flex w-full cursor-pointer flex-wrap items-center gap-x-6 gap-y-2 p-4 text-left hover:bg-white/[0.04]">
                <span className="min-w-44 flex-1"><span className="block font-semibold">{x.nombre}</span><span className="block text-sm text-neutral-400">{[x.id, x.puesto, areaDe(e, x.area)].filter(Boolean).join(" · ")}</span></span>
                <span className="flex flex-wrap gap-2">{x.baja ? <Etiqueta>Baja</Etiqueta> : p.length ? p.map((t) => <Etiqueta key={t} color={t === "Sin celular" || t === "Sin horario" ? "rojo" : "ambar"}>{t}</Etiqueta>) : <Etiqueta color="verde">Completo</Etiqueta>}</span>
                <ChevronRight size={18} aria-hidden className="ml-auto text-neutral-500" />
              </button>
            </li>
          );
        })}
        {lista.length === 0 && <li className="p-6 text-center text-sm text-neutral-400">Nadie coincide con esa búsqueda.</li>}
      </ul>
      {lista.length > limite && <button type="button" onClick={() => setLimite(limite + 50)} className="mt-3 min-h-11 w-full cursor-pointer rounded-xl border border-white/15 text-sm hover:bg-white/5">Ver más ({limite} de {lista.length})</button>}
    </div>
  );
}
