import type { Metadata } from "next";
import { VistaTrabajador } from "./vista-trabajador";

export const metadata: Metadata = { title: "Mi asistencia · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
// `src/proxy.ts` ya exige sesión para esta ruta.
export default function MiAsistenciaPage() {
  return (
    <div className="min-h-dvh bg-[#070707] font-sans text-neutral-100 [color-scheme:dark] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-emerald-400">
      <VistaTrabajador />
    </div>
  );
}
