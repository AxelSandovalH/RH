import type { Metadata } from "next";
import Link from "next/link";
import { Titulo } from "@/components/ui";
import { Controles } from "./controles";
import { VistaTrabajador } from "./vista-trabajador";

export const metadata: Metadata = { title: "Vista del trabajador · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function TrabajadorPage() {
  return (
    <>
      <div className="hidden md:block">
        <Titulo descripcion="Así vería cada persona su app en el celular. Prueba con datos inventados.">Trabajador</Titulo>
      </div>
      <div className="gap-6 md:grid xl:grid-cols-[minmax(0,1fr)_390px_minmax(0,1fr)]">
        {/* En computadora se dibuja un celular; en un celular real ocupa toda la pantalla, como la vería el empleado.
            `translate-x-0` hace que lo que es `fixed` adentro se quede dentro del celular. */}
        <div className="fixed inset-0 z-30 translate-x-0 overflow-hidden bg-[#070707] md:static md:mx-auto md:h-[calc(100dvh-13rem)] md:max-h-[800px] md:min-h-[600px] md:w-full md:max-w-[390px] md:rounded-[2.25rem] md:border-[6px] md:border-neutral-700 xl:col-start-2">
          <div className="h-full overflow-y-auto overscroll-contain [scrollbar-width:none]">
            <VistaTrabajador salida={<Link href="/admin" className="flex min-h-11 items-center px-1 text-sm font-medium text-neutral-400 md:hidden">Volver a RH</Link>} />
          </div>
        </div>
        <div className="mx-auto hidden w-full max-w-[390px] md:order-first md:block xl:order-none xl:mx-0 xl:max-w-72"><Controles /></div>
      </div>
    </>
  );
}
