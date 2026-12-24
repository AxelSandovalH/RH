"use client";

import { useState } from "react";
import { FileText, Shirt } from "lucide-react";
import { Tarjeta } from "@/components/ui";
import { EMPLEADOS, YO, celularActivo, type Estado } from "@/lib/prototipo/tienda";
import { fechaCorta, fechaDe, momento } from "@/lib/prototipo/tiempo";
import { H1, Hoja } from "./piezas";

const DOCUMENTOS = [
  { nombre: "Acuerdo de registro electrónico", estado: "Aceptado", detalle: "Tú y la empresa aceptaron usar este sistema para registrar tu jornada." },
  { nombre: "Aviso de privacidad", estado: "Recibido", detalle: "Tu ubicación solo se toma en el momento de checar. No se te sigue durante el día." },
  { nombre: "Capacitación", estado: "Vista", detalle: "Aprendiste a checar, consultar tu historial y pedir correcciones." },
];

export function MisDatos({ e }: { e: Estado }) {
  const [verCurp, setVerCurp] = useState(false);
  const [verDocs, setVerDocs] = useState(false);
  const yo = EMPLEADOS.find((x) => x.id === YO)!;
  const acceso = e.accesos[YO], celular = celularActivo(acceso), fechaAceptado = momento(acceso.documentos ?? e.ahora);
  const datos = [["CURP", verCurp ? "[CURP de ejemplo]" : "•••• •••• •••• ••"], ["Empresa", "Empresa Demo, S.A. de C.V."], ["RFC", "[RFC de la empresa]"], ["Lugar", "Plaza Demo"], ["Celular", celular ? `Este, desde el ${fechaCorta(fechaDe(celular.desde))}` : "Sin ligar"]];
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
      <Tarjeta className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold">Mis uniformes</h2><p className="text-sm text-neutral-400">2 playeras talla M, entregadas</p></div>
        <Shirt size={26} aria-hidden className="shrink-0 text-emerald-400" />
      </Tarjeta>
      <button type="button" onClick={() => setVerDocs(true)} className="flex min-h-11 cursor-pointer items-center gap-2 self-center text-sm text-neutral-400">
        <FileText size={18} aria-hidden /> Documentos y privacidad
      </button>
      {verDocs && (
        <Hoja titulo="Documentos y privacidad" cerrar={() => setVerDocs(false)}>
          <ul className="divide-y divide-white/10">
            {DOCUMENTOS.map((d) => <li key={d.nombre} className="py-3"><p className="font-medium">{d.nombre}</p><p className="text-sm text-emerald-300">{d.estado} el {fechaAceptado}</p><p className="mt-1 text-sm text-neutral-300">{d.detalle}</p></li>)}
          </ul>
        </Hoja>
      )}
    </>
  );
}
