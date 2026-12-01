"use client";

import { useActionState } from "react";
import { solicitarModulo, type ResultadoAccion } from "./acciones";

export function BotonSolicitar({ modulo }: { modulo: string }) {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(solicitarModulo, null);
  return (
    <form action={accion}>
      <input type="hidden" name="modulo" value={modulo} />
      <button disabled={enviando} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {enviando ? "Enviando…" : "Solicitar módulo"}
      </button>
      {estado && !estado.ok && <p className="mt-2 text-xs text-red-600">{estado.mensaje}</p>}
    </form>
  );
}
