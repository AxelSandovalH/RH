import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROTOTIPO } from "@/lib/prototipo/activo";
import { VistaEncargado } from "./vista-encargado";

export const metadata: Metadata = { title: "Vista del encargado · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  if (!PROTOTIPO) notFound(); // apagado, esta dirección no existe
  return <VistaEncargado />;
}
