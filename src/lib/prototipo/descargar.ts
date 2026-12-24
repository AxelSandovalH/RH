/** Descarga un archivo generado en el navegador. */
export async function descargar(archivo: Blob, nombre: string): Promise<boolean> {
  const url = URL.createObjectURL(archivo), a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
