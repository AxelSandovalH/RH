import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { VistaTrabajador } from "./vista-trabajador";

export const metadata: Metadata = { title: "Vista del trabajador · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function TrabajadorPage() {
  return (
    <>
      <Titulo descripcion="Así vería cada persona su asistencia en el celular. Prueba con datos inventados.">Trabajador</Titulo>
      {/* `translate-x-0` hace que la barra inferior (fixed) se quede dentro del celular. */}
      <div className="mx-auto h-[calc(100dvh-13rem)] max-h-[800px] min-h-[560px] w-full max-w-[390px] translate-x-0 overflow-hidden rounded-[2.25rem] border-[6px] border-neutral-700 bg-[#070707]">
        <div className="h-full overflow-y-auto overscroll-contain [scrollbar-width:none]">
          <VistaTrabajador />
        </div>
      </div>
    </>
  );
}
