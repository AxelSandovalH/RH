"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Etiqueta } from "@/components/ui";
import { activos, agregarUno, llenarEmpresa, useTienda, type Estado } from "@/lib/prototipo/tienda";
import { crearArea, equipoDe, estadoArea, huecos, ponerVistoBueno, regresarArea, revisar } from "@/lib/prototipo/horarios";
import { fechaDe, lunesDe, plano, rangoSemana, sumaDias } from "@/lib/prototipo/tiempo";
import { Cuadricula } from "./cuadricula";
import { BOTON, VERDE } from "./estilos";

const ESTADO = { publicado: ["Publicado", "verde"], cambios: ["Cambios sin publicar", "ambar"], revision: ["Por aprobar", "ambar"], incompleto: ["Falta acomodar gente", "ambar"], vacio: ["Sin hacer", "gris"] };

export function CambiarSemana({ e, lunes, cambiar }: { e: Estado; lunes: string; cambiar: (l: string) => void }) {
  const actual = lunesDe(fechaDe(e.ahora));
  const flecha = "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 hover:bg-white/5 disabled:cursor-default disabled:opacity-35";
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Semana anterior" disabled={lunes <= "2026-12-21"} onClick={() => cambiar(sumaDias(lunes, -7))} className={flecha}><ChevronLeft size={20} aria-hidden /></button>
      <p aria-live="polite" className="min-w-40 flex-1 text-center font-semibold">{rangoSemana(lunes)}<span className="block text-sm font-normal text-neutral-400">{lunes === actual ? "Esta semana" : lunes === sumaDias(actual, 7) ? "Próxima semana" : ""}</span></p>
      <button type="button" aria-label="Semana siguiente" onClick={() => cambiar(sumaDias(lunes, 7))} className={flecha}><ChevronRight size={20} aria-hidden /></button>
    </div>
  );
}

/** RH ve todas las áreas y puede armar cualquiera; un negocio sin encargados usa "Todo el equipo". */
export function Horarios() {
  const e = useTienda();
  const [lunes, setLunes] = useState(() => lunesDe(fechaDe(e.ahora)));
  const [ver, setVer] = useState<string>("areas"); // "areas" | "*" | id de área
  const [nueva, setNueva] = useState(""), [buscar, setBuscar] = useState(""), [pendientes, setPendientes] = useState(false);
  const muchas = e.areas.length > 8, listas = e.areas.filter((a) => estadoArea(e, a.id, lunes) === "publicado").length;
  const area = e.areas.find((a) => a.id === ver);
  return (
    <>
      <section aria-label="Controles de prueba" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-amber-300/50 p-4 text-sm">
        <p><strong className="font-semibold">Para probar.</strong> <span className="text-neutral-400">Agrega gente inventada y acomódala. Se quita con Empezar de cero, en Trabajador.</span></p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { const n = agregarUno(area?.id); if (ver === "areas") setVer(n.area); }} className={BOTON}>Agregar un trabajador</button>
          {activos(e).length < 200 && <button type="button" onClick={() => { llenarEmpresa(300); setVer("*"); }} className={BOTON}>Llenar con 300</button>}
        </div>
      </section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <CambiarSemana e={e} lunes={lunes} cambiar={setLunes} />
        <label className="flex items-center gap-2 text-sm text-neutral-400">Ver
          <select value={ver} onChange={(ev) => setVer(ev.target.value)} className="min-h-11 rounded-lg border border-white/15 bg-[#111] px-3 text-neutral-100"><option value="areas">Todas las áreas</option><option value="*">Todo el equipo junto</option>{e.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select>
        </label>
      </div>
      {ver !== "areas" ? (
        <>
          <div className="mb-4 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" onClick={() => setVer("areas")} className="flex min-h-11 cursor-pointer items-center gap-1 text-sm text-neutral-300"><ChevronLeft size={18} aria-hidden /> Áreas</button>
            <h2 className="text-xl font-semibold">{area?.nombre ?? "Todo el equipo"}</h2>
            {area && <p className="text-sm text-neutral-400">{encargadosDe(e, area.id)}</p>}
            {area && estadoArea(e, area.id, lunes) === "revision" && <button type="button" onClick={() => regresarArea(area.id, lunes)} className={BOTON}>Regresar al encargado</button>}
          </div>
          <Cuadricula key={`${ver}${lunes}`} e={e} area={area?.id ?? null} lunes={lunes} quien="rh" />
        </>
      ) : (
        <>
          {muchas && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <input type="search" aria-label="Buscar área o encargado" value={buscar} onChange={(ev) => setBuscar(ev.target.value)} placeholder="Buscar área o encargado" className="min-h-11 w-full rounded-lg border border-white/15 bg-[#111] px-3 text-base sm:w-64" />
              <button type="button" aria-pressed={pendientes} onClick={() => setPendientes(!pendientes)} className={`${BOTON} ${pendientes ? "border-emerald-400 bg-emerald-400/10 font-semibold" : ""}`}>Solo sin publicar ({e.areas.length - listas})</button>
              <p className="text-sm text-neutral-400 sm:ml-auto">{listas} de {e.areas.length} áreas publicadas</p>
            </div>
          )}
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {e.areas.filter((a) => !muchas || ((!pendientes || estadoArea(e, a.id, lunes) !== "publicado") && plano(`${a.nombre} ${encargadosDe(e, a.id)}`).includes(plano(buscar.trim())))).map((a) => {
              const estado = ESTADO[estadoArea(e, a.id, lunes)], faltan = huecos(e, a.id, lunes).reduce((t, h) => t + h.falta, 0), notas = revisar(e, a.id, lunes).length, gente = equipoDe(e, a.id).length;
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setVer(a.id)} className="flex h-full w-full cursor-pointer flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left hover:border-emerald-400/50">
                    <span className="flex items-start justify-between gap-3"><span className="text-lg font-semibold">{a.nombre}</span>{gente > 0 && <Etiqueta color={estado[1]}>{estado[0]}</Etiqueta>}</span>
                    <span className="text-sm text-neutral-400">{gente} {gente === 1 ? "persona" : "personas"}. {encargadosDe(e, a.id)}</span>
                    <span className="mt-auto pt-3 text-sm">{faltan > 0 && <span className="block text-neutral-200">Faltan {faltan} lugares por cubrir</span>}{notas > 0 && <span className="block text-neutral-400">{notas} {notas === 1 ? "cosa" : "cosas"} por revisar</span>}{!faltan && !notas && gente > 0 && <span className="text-neutral-400">Sin pendientes</span>}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-white/10 p-5 text-sm">
              <h2 className="text-base font-semibold">¿Tu negocio es pequeño?</h2>
              <p className="mt-1 mb-3 text-neutral-400">No necesitas áreas ni encargados. Arma el horario de todos en una sola cuadrícula.</p>
              <button type="button" onClick={() => setVer("*")} className={VERDE}>Hacer el de todo el equipo</button>
            </section>
            <section className="rounded-2xl border border-white/10 p-5 text-sm">
              <h2 className="text-base font-semibold">Áreas y encargados</h2>
              <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" checked={e.vistoBueno} onChange={(ev) => ponerVistoBueno(ev.target.checked)} className="size-5 shrink-0 accent-emerald-400" /> RH aprueba antes de que un encargado publique</label>
              <form onSubmit={(ev) => { ev.preventDefault(); if (nueva.trim()) { crearArea(nueva.trim()); setNueva(""); } }} className="mt-2 flex gap-2">
                <input aria-label="Nombre del área" maxLength={30} value={nueva} onChange={(ev) => setNueva(ev.target.value)} placeholder="Nueva área" className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-transparent px-3 text-base" />
                <button type="submit" disabled={!nueva.trim()} className={BOTON}>Agregar</button>
              </form>
              <p className="mt-2 text-neutral-400">El encargado se nombra en su ficha de empleado.</p>
            </section>
          </div>
        </>
      )}
    </>
  );
}

function encargadosDe(e: Estado, area: string) {
  const n = activos(e).filter((x) => x.area === area && x.encargado).map((x) => x.nombre);
  return n.length ? `Encargado: ${n.join(", ")}` : "Sin encargado, lo hace RH";
}
