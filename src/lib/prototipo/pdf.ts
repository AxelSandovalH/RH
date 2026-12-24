// Generador mínimo de PDF (texto, líneas y rectángulos en Helvetica), para no agregar una dependencia.
// Coordenadas en puntos, con el origen arriba a la izquierda. Hoja carta horizontal.

export const ANCHO = 792, ALTO = 612;
type Color = [number, number, number];

export class Pdf {
  private paginas: string[] = [];
  pagina() { this.paginas.push(""); return this; }
  get total() { return this.paginas.length; }
  private pon(s: string, n = this.paginas.length - 1) { this.paginas[n] += s + "\n"; }
  texto(x: number, y: number, s: string, { t = 9, negrita = false, color = [0.1, 0.1, 0.1] as Color, pagina }: { t?: number; negrita?: boolean; color?: Color; pagina?: number } = {}) {
    // Sólo Latin-1: cubre el español.
    const limpio = [...s].map((c) => (c.charCodeAt(0) < 256 ? c : "?")).join("").replace(/([\\()])/g, "\\$1");
    this.pon(`BT /${negrita ? "B" : "R"} ${t} Tf ${color.join(" ")} rg ${x} ${ALTO - y} Td (${limpio}) Tj ET`, pagina);
  }
  caja(x: number, y: number, w: number, h: number, color: Color) { this.pon(`${color.join(" ")} rg ${x} ${ALTO - y - h} ${w} ${h} re f`); }
  linea(x1: number, y: number, x2: number, gris = 0.8) { this.pon(`${gris} G 0.6 w ${x1} ${ALTO - y} m ${x2} ${ALTO - y} l S`); }

  blob(titulo: string) {
    const objetos: string[] = ["<< /Type /Catalog /Pages 2 0 R /Lang (es-MX) >>", "",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
      `<< /Title (${titulo.replace(/([\\()])/g, "\\$1")}) >>`];
    const hijos = this.paginas.map((c) => {
      const n = objetos.push(`<< /Length ${c.length} >>\nstream\n${c}endstream`);
      return objetos.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Contents ${n} 0 R /Resources << /Font << /R 3 0 R /B 4 0 R >> >> >>`);
    });
    objetos[1] = `<< /Type /Pages /Count ${hijos.length} /Kids [${hijos.map((n) => `${n} 0 R`).join(" ")}] >>`;
    let s = "%PDF-1.4\n";
    const pos = objetos.map((o, i) => { const p = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const xref = s.length;
    s += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${pos.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([Uint8Array.from(s, (c) => c.charCodeAt(0))], { type: "application/pdf" });
  }
}
