"use client";

import { descargar } from "@/lib/prototipo/descargar";
import { pdfDocumentoEjemplo } from "./reporte";
import { TIPOS_DOC, anotarDescarga, nombreDe, type Documento, type Estado } from "./tienda";

const MAXIMO_PDF = 700_000; // la prueba guarda todo en el navegador, que tiene poco espacio

const comoTexto = (b: Blob) => new Promise<string>((ok, mal) => { const l = new FileReader(); l.onload = () => ok(l.result as string); l.onerror = mal; l.readAsDataURL(b); });

/** Prepara el archivo elegido: las fotos se reducen y los PDF se guardan tal cual. */
export async function leerArchivo(f: File): Promise<{ nombre: string; datos: string } | { error: string }> {
  try {
    if (f.type === "application/pdf") return f.size > MAXIMO_PDF ? { error: "En esta prueba el PDF debe pesar menos de 700 KB." } : { nombre: f.name, datos: await comoTexto(f) };
    if (!f.type.startsWith("image/")) return { error: "Elige una foto o un PDF." };
    const img = await createImageBitmap(f), escala = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * escala);
    c.height = Math.round(img.height * escala);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { nombre: f.name.replace(/\.\w+$/, "") + ".jpg", datos: c.toDataURL("image/jpeg", 0.75) };
  } catch {
    return { error: "No se pudo leer el archivo. Intenta con otro." };
  }
}

function contenido(e: Estado, d: Documento) {
  if (!d.datos) return pdfDocumentoEjemplo(e, d);
  const [cabeza, base] = d.datos.split(",");
  return new Blob([Uint8Array.from(atob(base), (c) => c.charCodeAt(0))], { type: cabeza.slice(5).split(";")[0] });
}

/** Descarga un documento del expediente y deja anotado quién lo hizo. */
export async function bajarDocumento(e: Estado, d: Documento, quien: string) {
  const extension = d.datos?.startsWith("data:image") ? "jpg" : "pdf";
  const listo = await descargar(contenido(e, d), `${TIPOS_DOC[d.tipo]} ${nombreDe(d.emp)}.${extension}`);
  if (listo) anotarDescarga(d.emp, quien, TIPOS_DOC[d.tipo]);
  return listo;
}
