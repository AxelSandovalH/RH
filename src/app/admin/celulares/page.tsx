import type { Metadata } from "next";
import { Titulo } from "@/components/ui";
import { Celulares } from "./celulares";

export const metadata: Metadata = { title: "Celulares · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  return (
    <>
      <Titulo descripcion="Cada persona checa desde un solo celular, y cada celular es de una sola persona. Prueba con datos inventados.">Celulares</Titulo>
      <Celulares />
    </>
  );
}
