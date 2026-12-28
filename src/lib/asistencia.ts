import { TZ } from "@/components/ui";

/** Fila de asistencia_dias() (migración 0012): una persona en un día. */
export type DiaAsistencia = {
  dia: string;
  id_empleado: string;
  nombre: string;
  puesto: string | null;
  horario: string | null;
  hora_entrada: string | null;
  entrada: string | null;
  salida: string | null;
  ubicacion: string | null;
  minutos: number | null;
  retardo: number;
  estado: keyof typeof ESTADOS;
};

export type FilaReporte = {
  id_empleado: string;
  nombre: string;
  puesto: string | null;
  horario: string | null;
  programados: number;
  asistencias: number;
  retardos: number;
  minutos_retardo: number;
  faltas: number;
  minutos: number;
};

export type Horario = { id: string; nombre: string; hora_entrada: string; hora_salida: string; dias: number[]; tolerancia_min: number };

export const ESTADOS = {
  a_tiempo: { texto: "A tiempo", color: "verde" },
  retardo: { texto: "Retardo", color: "ambar" },
  presente: { texto: "Presente", color: "verde" },
  falta: { texto: "Falta", color: "rojo" },
  por_llegar: { texto: "Por llegar", color: "azul" },
  descanso: { texto: "Descanso", color: "gris" },
  sin_checar: { texto: "Sin checar", color: "gris" },
} as const;

export const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
export const MAX_DIAS = 93;

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

export function sumarDias(fecha: string, dias: number) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export const esFecha = (f?: string): f is string => !!f && FECHA.test(f) && !Number.isNaN(Date.parse(f)) && sumarDias(f, 0) === f;

/** Periodo pedido en la URL; si falta o no es válido, los últimos `dias` días. */
export function periodo({ desde, hasta }: { desde?: string; hasta?: string }, dias = 30) {
  const fin = esFecha(hasta) && hasta <= hoy() ? hasta : hoy();
  const minimo = sumarDias(fin, 1 - MAX_DIAS);
  const inicio = esFecha(desde) && desde <= fin ? desde : sumarDias(fin, 1 - dias);
  return { desde: inicio < minimo ? minimo : inicio, hasta: fin };
}

export const fmtDia = (dia: string) =>
  new Date(`${dia}T12:00:00Z`).toLocaleDateString("es-MX", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

export const fmtDuracion = (min: number | null) => (min == null ? "—" : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`);

/** "08:00:00" → "8:00 a.m." */
export const fmtProgramada = (hora: string) =>
  new Date(`2000-01-01T${hora}Z`).toLocaleTimeString("es-MX", { timeZone: "UTC", hour: "numeric", minute: "2-digit" });

export function fmtDias(dias: number[]) {
  const d = [...dias].sort((a, b) => a - b);
  const seguidos = d.length > 2 && d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  return seguidos ? `${DIAS[d[0] - 1]} a ${DIAS[d[d.length - 1] - 1]}` : d.map((x) => DIAS[x - 1]).join(", ");
}
