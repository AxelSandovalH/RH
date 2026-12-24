"use client";

import { useState } from "react";
import { ChevronLeft, Download, FileUp } from "lucide-react";
import { Etiqueta } from "@/components/ui";
import { bajarDocumento, leerArchivo } from "@/lib/prototipo/archivos";
import { descargar } from "@/lib/prototipo/descargar";
import { pdfAceptacion, pdfDatos, pdfHistorial } from "@/lib/prototipo/reporte";
import { INICIO_REGISTROS, TIPOS_DOC, anotarDescarga, docDe, docsPorEntregar, empleadoDe, nombreDe, subirDocumento, type Estado, type TipoDoc } from "@/lib/prototipo/tienda";
import { fechaDe, momento } from "@/lib/prototipo/tiempo";
import { H1, type Ir } from "./piezas";

export function MisDocumentos({ e, ir }: { e: Estado; ir: Ir }) {
  const [aviso, setAviso] = useState("");
  const yo = nombreDe(e.yo), hoy = fechaDe(e.ahora), faltan = docsPorEntregar(e, e.yo), ingreso = empleadoDe(e, e.yo).ingreso;
  const guardados = (Object.keys(TIPOS_DOC) as TipoDoc[]).map((t) => docDe(e, e.yo, t)).filter((d) => d && d.estado !== "rechazado").map((d) => d!);
  const resultado = (listo: boolean) => setAviso(listo ? "Listo, busca el archivo en tus descargas." : "No se descargó el archivo. Intenta de nuevo.");
  const generados: [string, string, () => Blob][] = [
    ["Mis datos registrados", "Nombre, CURP, puesto y empresa", () => pdfDatos(e, e.yo)],
    ["Mi historial de jornada", "Todas tus entradas y salidas", () => pdfHistorial(e, e.yo, ingreso > INICIO_REGISTROS ? ingreso : INICIO_REGISTROS, hoy)],
    ["Acuerdo y aviso de privacidad", "Constancia de lo que aceptaste", () => pdfAceptacion(e, e.yo)],
  ];
  const renglon = "flex min-h-16 w-full cursor-pointer items-center gap-3 py-3 text-left";
  return (
    <>
      <button type="button" onClick={() => ir("datos")} className="flex min-h-11 cursor-pointer items-center gap-2 self-start text-neutral-300"><ChevronLeft size={20} aria-hidden /> Mis datos</button>
      <h1 className={H1}>Mis documentos</h1>

      {faltan.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Por entregar</h2>
          {faltan.map((t) => <Subir key={t} e={e} tipo={t} />)}
          <p className="text-sm text-amber-300">Es una prueba: no subas documentos reales.</p>
        </section>
      )}

      <section>
        <h2 className="font-semibold">Para ver y descargar</h2>
        <ul className="divide-y divide-white/10">
          {guardados.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={async () => resultado(await bajarDocumento(e, d, yo))} className={renglon}>
                <span className="min-w-0 flex-1"><span className="block font-medium">{TIPOS_DOC[d.tipo]}</span><span className="block text-sm text-neutral-400">{d.por === "rh" ? "Lo subió RH" : "Lo subiste tú"} el {momento(d.t)}</span></span>
                {d.estado === "pendiente" && <Etiqueta color="ambar">En revisión</Etiqueta>}
                <Download size={20} aria-hidden className="shrink-0 text-emerald-400" /><span className="sr-only">Descargar</span>
              </button>
            </li>
          ))}
          {generados.map(([nombre, detalle, hacer]) => (
            <li key={nombre}>
              <button type="button" onClick={async () => { const ok = await descargar(hacer(), `${nombre} ${yo}.pdf`); if (ok) anotarDescarga(e.yo, yo, nombre); resultado(ok); }} className={renglon}>
                <span className="min-w-0 flex-1"><span className="block font-medium">{nombre}</span><span className="block text-sm text-neutral-400">{detalle}</span></span>
                <Download size={20} aria-hidden className="shrink-0 text-emerald-400" /><span className="sr-only">Descargar</span>
              </button>
            </li>
          ))}
        </ul>
        {aviso && <p role="status" className="mt-2 text-sm text-emerald-300">{aviso}</p>}
      </section>
      <p className="text-sm text-neutral-400">Solo tú y Recursos Humanos pueden verlos.</p>
    </>
  );
}

function Subir({ e, tipo }: { e: Estado; tipo: TipoDoc }) {
  const [error, setError] = useState("");
  const previo = docDe(e, e.yo, tipo);
  async function elegir(f?: File) {
    if (!f) return;
    const a = await leerArchivo(f);
    if ("error" in a) setError(a.error); else subirDocumento(e.yo, tipo, a.nombre, a.datos, "trabajador");
  }
  return (
    <div className="rounded-2xl border border-white/15 p-4">
      <h3 className="font-medium">{TIPOS_DOC[tipo]}</h3>
      {previo?.estado === "rechazado" && <p className="mt-1 text-sm text-red-400">RH pidió otra copia: {previo.respuesta}</p>}
      <label className="mt-3 flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 font-semibold focus-within:border-emerald-400 hover:bg-white/5">
        <FileUp size={20} aria-hidden className="text-emerald-400" /> Tomar foto o elegir archivo
        <input type="file" accept="image/*,application/pdf" onChange={(ev) => void elegir(ev.target.files?.[0])} className="sr-only" />
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </div>
  );
}
