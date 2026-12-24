import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROTOTIPO } from "@/lib/prototipo/activo";
import Link from "next/link";
import { Titulo } from "@/components/ui";
import { Celular } from "./celular";
import { Controles } from "./controles";
import { VistaTrabajador } from "./vista-trabajador";

export const metadata: Metadata = { title: "Vista del trabajador · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function TrabajadorPage() {
  if (!PROTOTIPO) notFound(); // apagado, esta dirección no existe
  return (
    <>
      <div className="hidden md:block">
        <Titulo descripcion="Así vería cada persona su app en el celular. Prueba con datos inventados.">Trabajador</Titulo>
      </div>
      <div className="gap-6 md:grid xl:grid-cols-[minmax(0,1fr)_402px_minmax(0,1fr)]">
        <Celular>
          <VistaTrabajador salida={<Link href="/admin" className="flex min-h-11 items-center px-1 text-sm font-medium text-neutral-400 md:hidden">Volver a RH</Link>} />
        </Celular>
        <div className="mx-auto hidden w-full max-w-[390px] md:order-first md:block xl:order-none xl:mx-0 xl:max-w-72"><Controles /></div>
      </div>
    </>
  );
}
