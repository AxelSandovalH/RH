import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { Peticiones } from "./peticiones";

export const metadata: Metadata = { title: "Peticiones · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  return (
    <div className="max-w-6xl">
      <Titulo descripcion="Correcciones, checadas fuera de zona, justificantes y documentos de tu equipo. Prueba con datos inventados.">Peticiones</Titulo>
      <Peticiones />
    </div>
  );
}
