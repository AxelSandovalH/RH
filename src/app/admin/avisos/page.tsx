import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { PanelAvisos } from "./panel-avisos";

export const metadata: Metadata = { title: "Avisos · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  return (
    <div className="max-w-6xl">
      <Titulo descripcion="Mensajes para todo el equipo. Aparecen al inicio de su app. Prueba con datos inventados.">Avisos</Titulo>
      <PanelAvisos />
    </div>
  );
}
