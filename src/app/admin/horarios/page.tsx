import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { Horarios } from "./horarios";

export const metadata: Metadata = { title: "Horarios · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  return (
    <div className="max-w-6xl">
      <Titulo descripcion="El horario de cada persona, semana por semana. El trabajador lo ve cuando lo publicas. Prueba con datos inventados.">Horarios</Titulo>
      <Horarios />
    </div>
  );
}
