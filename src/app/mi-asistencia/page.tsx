import type { Metadata } from "next";
import Link from "next/link";
import { VistaTrabajador } from "./vista-trabajador";

export const metadata: Metadata = { title: "Mi asistencia · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
// `src/proxy.ts` ya exige sesión para esta ruta.
export default function MiAsistenciaPage() {
  return (
    <div className="min-h-dvh bg-[#070707] font-sans text-neutral-100 [color-scheme:dark] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-emerald-400">
      {/* Barra del prototipo: se quita cuando la vista sea para trabajadores reales. */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/5 px-4 text-sm">
        <Link href="/admin" className="flex min-h-11 items-center gap-1 font-semibold text-emerald-400">Volver a RH</Link>
        <p className="text-neutral-300">Datos inventados</p>
      </div>
      <VistaTrabajador />
    </div>
  );
}
