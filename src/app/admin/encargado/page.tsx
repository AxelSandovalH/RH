import type { Metadata } from "next";
import { VistaEncargado } from "./vista-encargado";

export const metadata: Metadata = { title: "Vista del encargado · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  return <VistaEncargado />;
}
