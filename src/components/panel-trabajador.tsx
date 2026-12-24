"use client";

import { X } from "lucide-react";
import { VistaTrabajador } from "@/app/mi-asistencia/vista-trabajador";

/**
 * Prototipo: la vista del trabajador en tamaño celular, a la derecha del panel de RH.
 * En pantallas anchas ocupa su propia columna; en las demás queda encima, pegada a la derecha.
 */
export function PanelTrabajador({ cerrar }: { cerrar: () => void }) {
  return (
    <aside aria-label="Vista del trabajador"
      className="fixed inset-y-0 right-0 z-20 flex w-full max-w-[400px] flex-col gap-3 border-l border-white/10 bg-[#0b0b0b] p-4 xl:sticky xl:top-0 xl:order-last xl:h-dvh xl:shrink-0">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Vista del trabajador</p>
          <p className="text-xs text-neutral-400">Prueba con datos inventados</p>
        </div>
        <button type="button" onClick={cerrar} aria-label="Cerrar vista del trabajador" className="flex size-11 cursor-pointer items-center justify-center rounded-xl text-neutral-400 hover:bg-white/5 hover:text-white">
          <X size={20} aria-hidden />
        </button>
      </div>
      {/* `translate-x-0` hace que la barra inferior (fixed) se quede dentro del celular. */}
      <div className="mx-auto min-h-0 w-full max-h-[800px] flex-1 translate-x-0 overflow-hidden rounded-[2.25rem] border-[6px] border-neutral-700 bg-[#070707]">
        <div className="h-full overflow-y-auto overscroll-contain [scrollbar-width:none]">
          <VistaTrabajador />
        </div>
      </div>
    </aside>
  );
}
