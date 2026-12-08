"use client";

import { useActionState } from "react";
import { agregarPrenda, cambiarSolicitud, moverInventario, type ResultadoAccion } from "./acciones";

function Mensaje({ estado }: { estado: ResultadoAccion }) {
  if (!estado) return null;
  return <span className={`text-xs ${estado.ok ? "text-emerald-400" : "text-red-400"}`}>{estado.mensaje}</span>;
}

export function AccionesSolicitud({ id, estatus, conAlertas }: { id: string; estatus: string; conAlertas: boolean }) {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(cambiarSolicitud, null);
  const boton = "rounded-md px-3 py-1 text-xs font-medium disabled:opacity-50";
  const borde = `${boton} border border-white/15`;
  const nueva = estatus === "pendiente" || estatus === "requiere_aprobacion";
  const autorizada = estatus === "aprobada" || estatus === "en_espera" || estatus === "surtida";
  if (!nueva && !autorizada) return null;
  return (
    <form action={accion} className="flex flex-col items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <input
        name="motivo"
        aria-label="Motivo"
        placeholder={nueva ? (conAlertas ? "Motivo de la excepción o del rechazo" : "Motivo (para rechazar)") : "Motivo (para cancelar)"}
        className="w-64 max-w-full rounded-md border border-white/15 px-2 py-1 text-xs"
      />
      <div className="flex flex-wrap justify-end gap-2">
        {nueva && <button name="accion" value="autorizar" disabled={enviando} className={`${boton} bg-emerald-400 text-neutral-950 hover:bg-emerald-300`}>{conAlertas ? "Autorizar excepción" : "Autorizar"}</button>}
        {nueva && <button name="accion" value="rechazar" disabled={enviando} className={borde}>Rechazar</button>}
        {estatus === "aprobada" && <button name="accion" value="autorizar" disabled={enviando} className={`${boton} bg-emerald-400 text-neutral-950 hover:bg-emerald-300`}>Revisar existencia</button>}
        {estatus === "surtida" && <button name="accion" value="entregar" disabled={enviando} className={`${boton} bg-sky-400 text-neutral-950`}>Marcar entregada</button>}
        {autorizada && <button name="accion" value="cancelar" disabled={enviando} className={borde}>Cancelar</button>}
      </div>
      <Mensaje estado={estado} />
    </form>
  );
}

export function FormPrenda() {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(agregarPrenda, null);
  const input = "rounded-lg border border-white/15 px-3 py-2 text-sm";
  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input name="prenda" placeholder="Prenda (ej. camisa)" className={`${input} w-40`} />
      <input name="talla" placeholder="Talla" className={`${input} w-24`} />
      <input name="stock_minimo" type="number" min={0} placeholder="Mínimo" className={`${input} w-24`} />
      <button disabled={enviando} className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-emerald-300 disabled:opacity-60">
        Agregar prenda
      </button>
      <Mensaje estado={estado} />
    </form>
  );
}

export function FormMovimiento({ sku }: { sku: string }) {
  const [estado, accion, enviando] = useActionState<ResultadoAccion, FormData>(moverInventario, null);
  return (
    <form action={accion} className="flex items-center justify-end gap-2">
      <input type="hidden" name="sku" value={sku} />
      <input name="cantidad" type="number" placeholder="+/-" className="w-20 rounded-md border border-white/15 px-2 py-1 text-sm" />
      <button disabled={enviando} className="rounded-md border border-white/15 px-3 py-1 text-xs disabled:opacity-50">Aplicar</button>
      <Mensaje estado={estado} />
    </form>
  );
}
