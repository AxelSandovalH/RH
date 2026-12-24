// Historial de jornada para descargar (PDF y CSV).

import { ANCHO, Pdf } from "./pdf";
import { TEXTO_MARCA, TIPOS_DOC, empleadoDe, resumenDia, type Documento, type Estado } from "./tienda";
import { diaCorto, diasEntre, duracion, fechaCorta, fechaDe, hora, momento, sumaDias } from "./tiempo";

export const EMPRESA = { nombre: "Empresa Demo, S.A. de C.V.", rfc: "[RFC de la empresa]" };

const ESTADOS = { completo: "", en_turno: "En turno", sin_salida: "Falta salida", falta: "Falta", justificada: "Falta justificada", sin_registro: "Sin registro", descanso: "Descanso" };
const COLUMNAS = ["Fecha", "Turno asignado", "Entrada", "Descanso", "Salida", "Ordinarias", "Extra", "Observaciones"];
const X = [40, 122, 244, 306, 432, 494, 556, 604];

function filas(e: Estado, emp: string, desde: string, hasta: string) {
  const dias = Array.from({ length: diasEntre(desde, hasta) + 1 }, (_, i) => resumenDia(e, emp, sumaDias(desde, i)));
  return dias.map((d) => {
    const corregida = d.j.marcas.some((m) => m.corregida && m.estado === "ok"), revisar = d.j.marcas.some((m) => m.estado === "por_revisar");
    return {
      d, obs: [ESTADOS[d.estado], corregida && "Corregido por RH", revisar && "Por revisar en RH"].filter(Boolean).join(". "),
      celdas: [`${diaCorto(d.fecha)} ${fechaCorta(d.fecha)}`, d.turno ? `${hora(d.turno.ini)} a ${hora(d.turno.fin)}` : "", d.j.entrada ? hora(d.j.entrada.min) : "",
        d.j.descansos.map((x) => `${hora(x.ini)} a ${x.fin ? hora(x.fin) : ""}`).join(", "), d.j.salida ? hora(d.j.salida.min) : "", d.ordinarias ? duracion(d.ordinarias) : "", d.extra ? duracion(d.extra) : ""],
    };
  });
}

export function pdfHistorial(e: Estado, emp: string, desde: string, hasta: string) {
  const p = new Pdf(), yo = empleadoDe(e, emp), datos = filas(e, emp, desde, hasta);
  const suma = (c: "ordinarias" | "extra") => datos.reduce((t, f) => t + f.d[c], 0);
  const gris: [number, number, number] = [0.38, 0.38, 0.38];
  let y = 0;
  const encabezado = () => {
    p.pagina();
    p.texto(40, 48, "Registro de jornada laboral", { t: 18, negrita: true });
    p.texto(ANCHO - 190, 48, "EJEMPLO, datos inventados", { t: 10, negrita: true, color: [0.75, 0.1, 0.15] });
    const izq = [["Trabajador", yo.nombre], ["CURP", yo.curp || "Sin registrar"], ["Puesto", `${yo.puesto} (núm. ${yo.id})`]], der = [["Empresa", EMPRESA.nombre], ["RFC", EMPRESA.rfc], ["Periodo", `${fechaCorta(desde)} ${desde.slice(0, 4)} al ${fechaCorta(hasta)} ${hasta.slice(0, 4)}`]];
    [izq, der].forEach((g, k) => g.forEach(([a, b], i) => { p.texto(40 + k * 356, 74 + i * 15, a, { color: gris }); p.texto(104 + k * 356, 74 + i * 15, b, { negrita: i === 0 }); }));
    y = 124;
  };
  const cabeza = () => {
    p.caja(34, y, ANCHO - 68, 20, [0.02, 0.08, 0.05]);
    COLUMNAS.forEach((c, i) => p.texto(X[i], y + 13.5, c, { t: 8.5, negrita: true, color: [1, 1, 1] }));
    y += 20;
  };
  const cabe = (alto: number, tabla = false) => { if (y + alto > 560) { encabezado(); if (tabla) cabeza(); } };

  encabezado();
  cabeza();
  for (const f of datos) {
    cabe(19, true);
    const apagado = f.d.estado === "descanso";
    [...f.celdas, f.obs].forEach((c, i) => p.texto(X[i], y + 13, c, { t: 8.5, color: apagado ? gris : f.d.estado === "falta" && i === 7 ? [0.75, 0.1, 0.15] : undefined }));
    y += 19;
    p.linea(34, y, ANCHO - 34);
  }
  cabe(40);
  p.texto(X[0], y + 18, "Total del periodo", { t: 10, negrita: true });
  p.texto(X[5], y + 18, duracion(suma("ordinarias")), { t: 10, negrita: true });
  p.texto(X[6], y + 18, duracion(suma("extra")), { t: 10, negrita: true });
  y += 40;

  const cambios = e.peticiones.filter((x) => x.emp === emp && x.tipo !== "documento" && x.fecha >= desde && x.fecha <= hasta).sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.creada - b.creada));
  if (cambios.length) {
    cabe(36);
    p.texto(40, y + 10, "Correcciones, revisiones y justificantes", { t: 11, negrita: true });
    y += 20;
    for (const c of cambios) {
      cabe(26);
      const que = c.tipo === "justificante" ? "Justificante de falta" : `${c.tipo === "zona" ? "Checada fuera de zona" : "Corrección"}: ${TEXTO_MARCA[c.marca!].toLowerCase()}, ${hora(c.min!)}`;
      const como = c.estado === "pendiente" ? "En revisión" : `${c.estado === "aprobada" ? "Aprobada" : "Rechazada"} el ${momento(c.resuelta!)}`;
      const corto = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 3)}...` : s);
      p.texto(40, y + 9, `${fechaCorta(c.fecha)}. ${que}. ${como}.${c.ajuste ? ` Quedó: ${c.ajuste}.` : ""}`.replace(/\.\./g, "."));
      p.texto(40, y + 20, corto(`Motivo: ${c.motivo}${c.respuesta ? `. Respuesta de RH: ${c.respuesta}` : ""}`, 150), { t: 8.5, color: gris });
      y += 27;
    }
  }
  for (let i = 0; i < p.total; i++) p.texto(40, 590, `Generado con Xayac el ${momento(e.ahora)} de ${fechaDe(e.ahora).slice(0, 4)}. Página ${i + 1} de ${p.total}.`, { t: 8, color: gris, pagina: i });
  return p.blob(`Registro de jornada de ${yo.nombre}`);
}

export function csvHistorial(e: Estado, emp: string, desde: string, hasta: string) {
  const yo = empleadoDe(e, emp);
  const celda = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lineas = filas(e, emp, desde, hasta).map((f) => [yo.nombre, yo.curp, EMPRESA.nombre, EMPRESA.rfc, f.d.fecha, ...f.celdas.slice(1, 5), f.d.ordinarias, f.d.extra, f.obs]);
  const encabezados = ["Trabajador", "CURP", "Empresa", "RFC", "Fecha", "Turno asignado", "Entrada", "Descanso", "Salida", "Minutos ordinarios", "Minutos extra", "Observaciones"];
  return new Blob(["\ufeff" + [encabezados, ...lineas].map((l) => l.map(celda).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
}

/** Hoja sencilla con título y renglones "dato: valor". */
function pdfSimple(e: Estado, titulo: string, renglones: [string, string][], pie: string) {
  const p = new Pdf().pagina(), gris: [number, number, number] = [0.38, 0.38, 0.38];
  p.texto(40, 60, titulo, { t: 20, negrita: true });
  p.texto(40, 82, "EJEMPLO, datos inventados. Sin validez.", { t: 10, negrita: true, color: [0.75, 0.1, 0.15] });
  renglones.forEach(([a, b], i) => { p.texto(40, 122 + i * 24, a, { t: 11, color: gris }); p.texto(240, 122 + i * 24, b, { t: 11 }); });
  p.texto(40, 570, pie, { t: 9, color: gris });
  p.texto(40, 590, `Generado con Xayac el ${momento(e.ahora)} de ${fechaDe(e.ahora).slice(0, 4)}`, { t: 8, color: gris });
  return p.blob(titulo);
}

export function pdfDatos(e: Estado, emp: string) {
  const x = empleadoDe(e, emp);
  return pdfSimple(e, "Mis datos registrados", [["Nombre", x.nombre], ["Número de empleado", x.id], ["Puesto", x.puesto], ["CURP", x.curp || "Sin registrar"], ["Teléfono", x.telefono || "Sin registrar"], ["Lugar de trabajo", x.lugar], ["Fecha de ingreso", `${fechaCorta(x.ingreso)} ${x.ingreso.slice(0, 4)}`], ["Empresa", EMPRESA.nombre], ["RFC de la empresa", EMPRESA.rfc]], "Si algo está mal, pide a Recursos Humanos que lo corrija.");
}

export function pdfAceptacion(e: Estado, emp: string) {
  const x = empleadoDe(e, emp), t = e.accesos[emp].documentos, cuando = t === undefined ? "Pendiente" : `${momento(t)} de ${fechaDe(t).slice(0, 4)}`;
  return pdfSimple(e, "Constancia de aceptación", [["Trabajador", `${x.nombre} (${x.id})`], ["Empresa", EMPRESA.nombre], ["Acuerdo de registro electrónico", `Aceptado el ${cuando}`], ["Aviso de privacidad", `Recibido el ${cuando}`], ["Capacitación de uso", `Vista el ${cuando}`]], "[Aquí va el texto completo que aceptó, redactado o revisado por un abogado]");
}

export const pdfDocumentoEjemplo = (e: Estado, d: Documento) =>
  pdfSimple(e, TIPOS_DOC[d.tipo], [["Trabajador", empleadoDe(e, d.emp).nombre], ["Archivo", d.nombre], ["Subido el", momento(d.t)]], "Archivo de muestra: ocupa el lugar del documento real.");
