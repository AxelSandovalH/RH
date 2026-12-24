// Datos INVENTADOS para el diseño de "Mi asistencia". No se consulta la base de datos.
// Al conectarla, este archivo se borra y los datos salen de `checadas` y `empleados`.

export type Dia = {
  id: string;
  corto: string;
  numero: number;
  entrada: string;
  salida: string | null;
  descanso: string | null;
  ordinarias: number; // minutos
  extra: number; // minutos
  estado: "completo" | "en_turno" | "falta_salida";
};

export type Semana = { rango: string; dias: Dia[] };

const H = 60;
const COMIDA = "1:00 a 2:00 p.m.";

const completo = (
  id: string, corto: string, numero: number, entrada: string, salida: string, extra = 0, ordinarias = 8 * H, descanso: string | null = COMIDA,
): Dia => ({ id, corto, numero, entrada, salida, descanso, ordinarias, extra, estado: "completo" });

export const TOPE_SEMANAL = 46 * H; // máximo ordinario por semana en 2027

export const EMPLEADO = {
  nombre: "Elena Paz",
  puesto: "Auxiliar de limpieza",
  curp: "[CURP de ejemplo]",
  empresa: "Empresa Demo, S.A. de C.V.",
  rfc: "[RFC de la empresa]",
  lugar: "Plaza Demo",
};

export const HOY = { fecha: "Jueves 14 de enero de 2027", hora: "11:31 a.m." };

/** De la más antigua a la actual. */
export const SEMANAS: Semana[] = [
  {
    rango: "4 al 10 de enero",
    dias: [
      completo("04", "Lun", 4, "8:03 a.m.", "5:03 p.m."),
      completo("05", "Mar", 5, "8:00 a.m.", "5:00 p.m."),
      completo("06", "Mié", 6, "8:02 a.m.", "6:02 p.m.", H),
      completo("07", "Jue", 7, "8:05 a.m.", "5:05 p.m."),
      completo("08", "Vie", 8, "8:01 a.m.", "5:01 p.m."),
      completo("09", "Sáb", 9, "8:04 a.m.", "2:04 p.m.", 0, 6 * H, null),
    ],
  },
  {
    rango: "11 al 17 de enero",
    dias: [
      completo("11", "Lun", 11, "8:05 a.m.", "5:05 p.m."),
      completo("12", "Mar", 12, "8:02 a.m.", "7:02 p.m.", 2 * H),
      { id: "13", corto: "Mié", numero: 13, entrada: "8:10 a.m.", salida: null, descanso: COMIDA, ordinarias: 0, extra: 0, estado: "falta_salida" },
      { id: "14", corto: "Jue", numero: 14, entrada: "8:01 a.m.", salida: null, descanso: null, ordinarias: 3 * H + 30, extra: 0, estado: "en_turno" },
    ],
  },
];

export const DOCUMENTOS = [
  { nombre: "Acuerdo de registro electrónico", estado: "Firmado el 4 de enero de 2027", detalle: "Tú y la empresa aceptaron usar este sistema para registrar tu jornada." },
  { nombre: "Aviso de privacidad", estado: "Recibido el 4 de enero de 2027", detalle: "Tu rostro se usa solo para identificarte al checar. No se usa para otros fines." },
  { nombre: "Capacitación", estado: "Completada el 4 de enero de 2027", detalle: "Aprendiste a checar, consultar tu historial y pedir correcciones." },
];

export const fmtDuracion = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};

export const sumar = (dias: Dia[], campo: "ordinarias" | "extra") => dias.reduce((t, d) => t + d[campo], 0);
