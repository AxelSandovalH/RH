import type { Metadata } from "next";
import { Personal } from "./personal";

export const metadata: Metadata = { title: "Personal · Xayac" };

// Prototipo con datos inventados: no lee ni guarda nada en la base de datos.
export default function Page() {
  return <Personal />;
}
