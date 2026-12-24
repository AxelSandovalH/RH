"use client";

import { useState } from "react";
import { bajarDocumento } from "@/lib/prototipo/archivos";
import { TIPOS_DOC, nombreDe, type Documento, type Estado } from "@/lib/prototipo/tienda";

/** Descarga y, si es foto, vista previa. `compacto` la omite para no dejar datos personales a la vista. */
export function VerDocumento({ e, d, quien, compacto }: { e: Estado; d: Documento; quien: string; compacto?: boolean }) {
  const [aviso, setAviso] = useState("");
  return (
    <div className="text-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!compacto && d.datos?.startsWith("data:image") && <img src={d.datos} alt={`${TIPOS_DOC[d.tipo]} de ${nombreDe(d.emp)}`} className="mb-2 max-h-64 rounded-lg border border-white/10" />}
      <button type="button" onClick={async () => setAviso((await bajarDocumento(e, d, quien)) ? "Descargado" : "No se descargó. Intenta de nuevo.")} className="min-h-11 cursor-pointer text-emerald-400 underline">Descargar</button>
      {aviso && <span role="status" className="ml-3 text-neutral-400">{aviso}</span>}
    </div>
  );
}
