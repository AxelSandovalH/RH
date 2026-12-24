"use client";

import { useState } from "react";
import { ChevronRight, FileText, Shirt } from "lucide-react";
import { BotonTema } from "@/components/boton-tema";
import { Tarjeta } from "@/components/ui";
import { celularActivo, docsPorEntregar, empleadoDe, type Estado } from "@/lib/prototipo/tienda";
import { fechaCorta, fechaDe } from "@/lib/prototipo/tiempo";
import { H1, type Ir } from "./piezas";

export function MisDatos({ e, ir }: { e: Estado; ir: Ir }) {
  const [verCurp, setVerCurp] = useState(false);
  const yo = empleadoDe(e, e.yo), celular = celularActivo(e.accesos[e.yo]), faltan = docsPorEntregar(e, e.yo).length;
  const datos = [["CURP", !yo.curp ? "Sin registrar" : verCurp ? yo.curp : "•••• •••• •••• ••"], ["Teléfono", yo.telefono || "Sin registrar"], ["Empresa", "Empresa Demo, S.A. de C.V."], ["RFC", "[RFC de la empresa]"], ["Lugar", yo.lugar], ["Ingreso", `${fechaCorta(yo.ingreso)} ${yo.ingreso.slice(0, 4)}`], ["Celular", celular ? `Este, desde el ${fechaCorta(fechaDe(celular.desde))}` : "Sin ligar"]];
  return (
    <>
      <div><h1 className={H1}>{yo.nombre}</h1><p className="mt-1 text-neutral-400">{yo.puesto}, número {yo.id}</p></div>
      <Tarjeta>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">En tu registro</h2>
          {yo.curp && <button type="button" onClick={() => setVerCurp(!verCurp)} className="min-h-11 cursor-pointer text-sm font-semibold text-emerald-400">{verCurp ? "Ocultar CURP" : "Mostrar CURP"}</button>}
        </div>
        <dl className="flex flex-col gap-2">{datos.map(([que, valor]) => <div key={que} className="flex gap-3"><dt className="w-20 shrink-0 text-neutral-400">{que}</dt><dd className="min-w-0 break-words">{valor}</dd></div>)}</dl>
      </Tarjeta>
      <button type="button" onClick={() => ir("documentos")} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left">
        <FileText size={24} aria-hidden className="shrink-0 text-emerald-400" />
        <span className="flex-1"><span className="block font-semibold">Mis documentos</span><span className={`block text-sm ${faltan ? "text-amber-300" : "text-neutral-400"}`}>{faltan ? `Te ${faltan === 1 ? "falta" : "faltan"} ${faltan} por entregar` : "Ver y descargar"}</span></span>
        <ChevronRight size={20} aria-hidden className="text-neutral-400" />
      </button>
      {e.yo === "D005" && (
        <Tarjeta className="flex items-center justify-between gap-3">
          <div><h2 className="font-semibold">Mis uniformes</h2><p className="text-sm text-neutral-400">2 playeras talla M, entregadas</p></div>
          <Shirt size={26} aria-hidden className="shrink-0 text-emerald-400" />
        </Tarjeta>
      )}
      <BotonTema className="border border-white/10 bg-white/[0.03]" />
    </>
  );
}
