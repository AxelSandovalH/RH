// Fechas y horas del prototipo. Un instante es un número de minutos desde 1970, en hora local.

export const DIA = 1440;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const utc = (fecha: string) => new Date(`${fecha}T00:00:00Z`);
export const instante = (fecha: string, min = 0) => utc(fecha).getTime() / 6e4 + min;
export const fechaDe = (t: number) => new Date(t * 6e4).toISOString().slice(0, 10);
export const minDe = (t: number) => ((t % DIA) + DIA) % DIA;
export const sumaDias = (fecha: string, n: number) => fechaDe(instante(fecha) + n * DIA);
export const diasEntre = (a: string, b: string) => (instante(b) - instante(a)) / DIA;
export const lunesDe = (fecha: string) => sumaDias(fecha, -((utc(fecha).getUTCDay() + 6) % 7));
export const semanaDe = (lunes: string) => [0, 1, 2, 3, 4, 5, 6].map((i) => sumaDias(lunes, i));

const mayus = (s: string) => s[0].toUpperCase() + s.slice(1);
export const diaCorto = (f: string) => mayus(DIAS[utc(f).getUTCDay()].slice(0, 3));
export const numDia = (f: string) => utc(f).getUTCDate();
/** Para buscar sin importar acentos ni mayúsculas. */
export const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const fechaLarga = (f: string) => `${mayus(DIAS[utc(f).getUTCDay()])} ${numDia(f)} de ${MESES[utc(f).getUTCMonth()]}`;
export const fechaCorta = (f: string) => `${numDia(f)} ${MESES[utc(f).getUTCMonth()].slice(0, 3)}`;
export function rangoSemana(lunes: string) {
  const fin = sumaDias(lunes, 6), mes = (f: string) => MESES[utc(f).getUTCMonth()];
  return mes(lunes) === mes(fin) ? `${numDia(lunes)} al ${numDia(fin)} de ${mes(fin)}` : `${numDia(lunes)} de ${mes(lunes)} al ${numDia(fin)} de ${mes(fin)}`;
}

export const hora = (min: number) => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, "0")} ${min % DIA < 720 ? "a.m." : "p.m."}`;
export const momento = (t: number) => `${fechaCorta(fechaDe(t))}, ${hora(minDe(t))}`;
export const duracion = (min: number) => (min && min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min / 60} h`);
/** Para <input type="time">: 1030 ↔ "17:10". */
export const aCampo = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const deCampo = (v: string) => { const [h, m] = v.split(":").map(Number); return h * 60 + m; };
