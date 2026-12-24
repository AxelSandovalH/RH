"use client";

import { useState } from "react";
import { ChevronDown, Shirt } from "lucide-react";
import { Tarjeta } from "@/components/ui";
import { EMPLEADOS, YO } from "@/lib/prototipo/tienda";
import { H1 } from "./piezas";

const DOCUMENTOS = [
  { nombre: "Acuerdo de registro electrónico", estado: "Firmado el 4 de enero de 2027", detalle: "Tú y la empresa aceptaron usar este sistema para registrar tu jornada." },
  { nombre: "Aviso de privacidad", estado: "Recibido el 4 de enero de 2027", detalle: "Tu rostro se usa solo para identificarte al checar, y tu ubicación solo se toma en ese momento." },
  { nombre: "Capacitación", estado: "Completada el 4 de enero de 2027", detalle: "Aprendiste a checar, consultar tu historial y pedir correcciones." },
];

export function MisDatos() {
  const [verCurp, setVerCurp] = useState(false);
  const yo = EMPLEADOS.find((x) => x.id === YO)!;
  const datos = [["CURP", verCurp ? "[CURP de ejemplo]" : "•••• •••• •••• ••"], ["Empresa", "Empresa Demo, S.A. de C.V."], ["RFC", "[RFC de la empresa]"], ["Lugar", "Plaza Demo"]];
  return (
    <>
      <div><h1 className={H1}>{yo.nombre}</h1><p className="mt-1 text-neutral-400">{yo.puesto}, número {yo.id}</p></div>
      <Tarjeta>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">En tu registro</h2>
          <button type="button" onClick={() => setVerCurp(!verCurp)} className="min-h-11 cursor-pointer text-sm font-semibold text-emerald-400">{verCurp ? "Ocultar CURP" : "Mostrar CURP"}</button>
        </div>
        <dl className="flex flex-col gap-2">{datos.map(([que, valor]) => <div key={que} className="flex gap-3"><dt className="w-20 shrink-0 text-neutral-400">{que}</dt><dd>{valor}</dd></div>)}</dl>
      </Tarjeta>
      <section>
        <h2 className="mb-1 font-semibold">Documentos y privacidad</h2>
        {DOCUMENTOS.map((d) => (
          <details key={d.nombre} className="group border-b border-white/10">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3">
              <span><span className="block font-medium">{d.nombre}</span><span className="block text-sm text-emerald-300">{d.estado}</span></span>
              <ChevronDown size={20} aria-hidden className="shrink-0 text-neutral-400 group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-neutral-300">{d.detalle}</p>
          </details>
        ))}
      </section>
      <Tarjeta className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold">Mis uniformes</h2><p className="text-sm text-neutral-400">2 playeras talla M, entregadas</p></div>
        <Shirt size={26} aria-hidden className="shrink-0 text-emerald-400" />
      </Tarjeta>
    </>
  );
}
