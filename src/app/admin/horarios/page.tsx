import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROTOTIPO } from "@/lib/prototipo/activo";
import { Titulo } from "@/components/ui";
import { Horarios } from "./horarios";

export const metadata: Metadata = { title: "Horarios · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  if (!PROTOTIPO) notFound(); // apagado, esta dirección no existe
  return (
    <div className="max-w-7xl">
      <Titulo descripcion="Arma la semana de cada área o de todo el equipo. Cada quien lo ve cuando lo publicas. Prueba con datos inventados.">Horarios</Titulo>
      <Horarios />
    </div>
  );
}
