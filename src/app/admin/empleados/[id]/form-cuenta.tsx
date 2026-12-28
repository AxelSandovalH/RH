"use client";

import { useActionState } from "react";
import { vincularCuenta, type ResultadoAccion } from "../acciones";

export function FormCuenta({ idEmpleado, correo }: { idEmpleado: string; correo: string | null }) {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(vincularCuenta, null);
  return (
    <form action={accion} className="grid gap-3 text-sm text-neutral-400">
      <input type="hidden" name="id_empleado" value={idEmpleado} />
      <label>Correo de su cuenta
        <input name="correo" type="email" defaultValue={correo ?? ""} placeholder="Vacío: sin acceso"
          className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-neutral-100" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={enviando} className="rounded-lg border border-white/15 px-4 py-2 text-neutral-100 disabled:opacity-60">{enviando ? "Guardando…" : "Guardar"}</button>
        {estado && <p role="status" className={estado.ok ? "text-emerald-400" : "text-red-400"}>{estado.mensaje}</p>}
      </div>
    </form>
  );
}
