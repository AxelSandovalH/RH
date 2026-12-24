"use client";

// PROTOTIPO: datos INVENTADOS que comparten la vista del trabajador y los módulos de RH.
// Viven sólo en este navegador; no se consulta ni se guarda nada en Supabase.
// Las funciones de abajo muestran qué operaciones necesitará la base cuando se conecte.

import { useSyncExternalStore } from "react";
import { DIA, diasEntre, fechaCorta, fechaDe, hora, instante, lunesDe, minDe, semanaDe, sumaDias } from "./tiempo";

export type TipoMarca = "entrada" | "ini_descanso" | "fin_descanso" | "salida";
export type Marca = {
  id: number; emp: string; fecha: string; tipo: TipoMarca; min: number;
  estado: "ok" | "por_revisar" | "rechazada" | "reemplazada";
  sinEnviar?: boolean; corregida?: boolean; nota?: string;
};
/** `fin` pasa de 1440 cuando el turno termina al día siguiente (nocturno). Las marcas usan la misma cuenta. */
/** `funcion`: lo que hace en ese turno cuando no es su puesto. */
export type Tramo = { ini: number; fin: number; area?: string; funcion?: string };
/** Lo que toca un día. `ini` y `fin` son los extremos; si es doble, `tramos` trae cada turno por separado. */
export type Turno = { ini: number; fin: number; lugar: string; tramos?: Tramo[] } | null;
export type TurnoGuardado = { id: string; ini: number; fin: number };
export type Area = { id: string; nombre: string };
export type Prestamo = { id: number; emp: string; aArea: string; fecha: string; turno: string; estado: "pendiente" | "aceptado" | "rechazado"; creado: number };
export type Plantilla = { id: number; area: string; nombre: string; dias: Record<string, Turno[]> };
export type Semana = { dias: Turno[] | null; borrador?: Turno[]; actualizado?: number };
export type Peticion = {
  id: number; emp: string; tipo: "correccion" | "zona" | "justificante" | "documento"; docId?: number; fecha: string; creada: number; motivo: string;
  visto?: { ok: boolean; quien: string; nota: string }; // opinión del encargado; decide RH
  marca?: TipoMarca; min?: number; marcaId?: number; archivo?: string; imagen?: string;
  estado: "pendiente" | "aprobada" | "rechazada"; respuesta?: string; resuelta?: number;
  ajuste?: string; // horas que RH cambió al aprobar
};
export type Aviso = { id: number; titulo: string; texto: string; importante: boolean; area?: string; creado: number; leidos: string[]; retirado?: boolean };
export type Celular = { nombre: string; desde: number; hasta?: number }; // con `hasta`, ya no puede checar
export type Acceso = { celulares: Celular[]; invitacion?: { codigo: string; vence: number }; documentos?: number };
export type Destino = "hoy" | "equipo" | "horario" | "avisos" | "documentos" | `dia:${string}`;
export type Notificacion = { id: number; emp: string; t: number; texto: string; ir: Destino; vista?: boolean; recordatorio?: boolean };
export type Estado = {
  areas: Area[]; turnos: TurnoGuardado[]; plantillas: Plantilla[]; prestamos: Prestamo[];
  cobertura: Record<string, Record<string, number[]>>; // área → turno → gente que hace falta de lunes a domingo
  vistoBueno: boolean; porAprobar: { area: string; lunes: string }[]; // si RH revisa antes de publicar
  encargado: string; // con qué encargado se está viendo su app
  sig: number; ahora: number;
  yo: string; // con qué trabajador se está viendo la app
  empleados: Empleado[]; documentos: Documento[]; pedidos: Record<string, TipoDoc[]>;
  bitacora: { t: number; emp: string; quien: string; que: string }[]; // quién vio o movió cada documento
  ubicacion: "en_zona" | "fuera" | "sin_gps"; internet: boolean;
  marcas: Marca[]; horarios: Record<string, Record<string, Semana>>; peticiones: Peticion[]; avisos: Aviso[]; notificaciones: Notificacion[];
  accesos: Record<string, Acceso>;
  ingreso: boolean; // la prueba está mostrando el primer ingreso del trabajador
  pausa: Record<string, number>; // hasta cuándo no recordar la salida ("sigo trabajando")
};

export type Tallas = { camisa: string; polo: string; pantalon: string; calzado: string; chaleco: string; casco: string };
export type Empleado = {
  relleno?: boolean; // persona inventada para probar con una empresa grande
  id: string; nombre: string; puesto: string; servicio: string; cliente: string; curp: string; telefono: string; lugar: string; ingreso: string;
  area: string; encargado?: boolean; // hace el horario de su área
  tallas: Tallas; rostro: boolean; baja?: string; // fecha en que dejó la empresa
};
export const SIN_TALLAS: Tallas = { camisa: "", polo: "", pantalon: "", calzado: "", chaleco: "", casco: "" };
export type TipoDoc = "contrato" | "curp" | "fiscal" | "nss" | "domicilio" | "identificacion";
export type Documento = {
  id: number; emp: string; tipo: TipoDoc; nombre: string; datos?: string; // sin `datos`, es un archivo de ejemplo
  por: "rh" | "trabajador"; t: number; estado: "pendiente" | "aceptado" | "rechazado" | "reemplazado"; respuesta?: string;
};
export const TIPOS_DOC: Record<TipoDoc, string> = {
  contrato: "Contrato", curp: "CURP", fiscal: "Constancia de situación fiscal", nss: "Número de seguro social", domicilio: "Comprobante de domicilio", identificacion: "Identificación oficial",
};
/** Los que se le pueden pedir al trabajador; el contrato sólo lo sube RH. */
export const DOCS_PEDIBLES: TipoDoc[] = ["curp", "fiscal", "nss", "domicilio", "identificacion"];
const INICIALES = [
  ["D001", "Ana Ruiz", "Auxiliar de limpieza"], ["D002", "Beto Lara", "Auxiliar de limpieza"], ["D003", "Carla Soto", "Supervisora"], ["D004", "Diego Mora", "Guardia"],
  ["D005", "Elena Paz", "Auxiliar de limpieza"], ["D006", "Fer Ríos", "Guardia"], ["D007", "Gabi Luna", "Jardinera"], ["D008", "Hugo Vera", "Técnico"],
];
/** Un grupo de restaurantes: cuatro áreas con turnos de 6 h y dobles (A 7-1, B 9-3, C 1-7, D 3-9, E 7-12). */
const RESTAURANTE: [string, string, string, string][] = [
  ["cortes", "Raúl Vega", "Encargado", "B B - B B D D"], ["cortes", "Sofía Cano", "Mesera", "C C C - C CE C"], ["cortes", "Tomás Gil", "Parrillero", "D D D D - D D"], ["cortes", "Úrsula León", "Mesera", "E E - E E E E"], ["cortes", "Víctor Sol", "Cocinero", "- D D CE D D D"], ["cortes", "Ximena Roa", "Cajera", "E - E E E E -"],
  ["postres", "Yola Mar", "Encargada", "B B B B B - -"], ["postres", "Zoe Luz", "Vendedora", "C C - C C C C"], ["postres", "Abel Río", "Vendedor", "D - D D D D D"], ["postres", "Bruno Téllez", "Vendedor", "- C C AD C C B"],
  ["desayunos", "Celia Mota", "Encargada", "A A A A A - -"], ["desayunos", "Darío Peña", "Cocinero", "A A - A A A A"], ["desayunos", "Erika Solís", "Mesera", "B - B B B B B"], ["desayunos", "Fabián Cruz", "Mesero", "- A A A A A A"], ["desayunos", "Greta Ibarra", "Cajera", "B B B - B B -"],
  ["comisariato", "Héctor Nava", "Encargado", "A A A A A A -"], ["comisariato", "Irene Campos", "Repostera", "A A - AC A A A"], ["comisariato", "Julio Rey", "Ayudante", "C C C C - C C"], ["comisariato", "Karla Vidal", "Repostera", "- B B B B B B"], ["comisariato", "Leo Franco", "Ayudante", "C C - C C - C"],
];
const LETRA: Record<string, [number, number]> = { A: [420, 780], B: [540, 900], C: [780, 1140], D: [900, 1260], E: [1140, 1440] };
RESTAURANTE.forEach(([, nombre, puesto], i) => INICIALES.push([`D${String(i + 9).padStart(3, "0")}`, nombre, puesto]));
const YO = "D005"; // la trabajadora con la que abre la prueba
export const LUGARES = ["Plaza Demo", "Torre Demo"];
export const nombreDe = (emp: string) => leer().empleados.find((x) => x.id === emp)?.nombre ?? emp;
export const activos = (e: Estado) => e.empleados.filter((x) => !x.baja);
export const empleadoDe = (e: Estado, emp: string) => e.empleados.find((x) => x.id === emp)!;

export const INICIO_REGISTROS = "2027-01-04";
export const DIAS_CORRECCION = 15;
export const TOPE_SEMANAL = 46 * 60; // máximo por semana en 2027
const RECORDAR_DESPUES = 30; // primer recordatorio: 30 min después de terminar el turno
const RECORDAR_CADA = 120; // y luego cada 2 horas
const SILENCIO = [22 * 60, 7 * 60]; // de 10 p.m. a 7 a.m. no se recuerda, salvo en turnos nocturnos
const ESPERA_NOCTURNA = 240; // tras un turno nocturno, hasta 4 h para checar salida como parte de esa jornada

export const TEXTO_MARCA: Record<TipoMarca, string> = { entrada: "Entrada", ini_descanso: "Inicio de descanso", fin_descanso: "Fin de descanso", salida: "Salida" };

/* ---------- Datos iniciales ---------- */

function inicial(): Estado {
  const HOY = "2027-01-14";
  const e: Estado = { sig: 1000, yo: YO, empleados: [], documentos: [], pedidos: {}, bitacora: [], areas: [["cortes", "Cortes"], ["postres", "Postres"], ["desayunos", "Desayunos"], ["comisariato", "Comisariato"], ["servicios", "Servicios generales"]].map(([id, nombre]) => ({ id, nombre })), plantillas: [], prestamos: [], cobertura: {}, vistoBueno: false, porAprobar: [], encargado: "D009",
    turnos: [[420, 780], [540, 900], [780, 1140], [900, 1260], [1140, 1440], [480, 1020], [1320, 1800]].map(([ini, fin]) => ({ id: `${ini}-${fin}`, ini, fin })), ahora: instante(HOY, 7 * 60 + 55), ubicacion: "en_zona", internet: true, marcas: [], horarios: {}, peticiones: [], avisos: [], notificaciones: [], accesos: {}, ingreso: false, pausa: {} };
  e.empleados = INICIALES.map(([id, nombre, puesto], i) => ({ id, nombre, puesto, area: RESTAURANTE[i - 8]?.[0] ?? "servicios", encargado: /^Encargad|^Supervisora/.test(puesto) || undefined, servicio: ["Limpieza", "Limpieza", "Limpieza", "Seguridad", "Limpieza", "Seguridad", "Jardinería", "Mantenimiento"][i] ?? "", cliente: "Plaza Demo", rostro: i < 5, tallas: i >= 7 ? SIN_TALLAS : { camisa: "MGMGMGM"[i], polo: "MGMGMGM"[i], pantalon: String(28 + (i % 4) * 2), calzado: String(24 + (i % 5)), chaleco: i === 3 || i === 5 ? "G" : "", casco: "" }, curp: "[CURP de ejemplo]", telefono: `55 0000 00${10 + i}`, lugar: LUGARES[i < 8 && i % 4 === 3 ? 1 : 0], ingreso: i === 7 ? HOY : `2025-0${(i % 9) + 1}-15` }));
  e.empleados.forEach(({ id }, i) => {
    if (i >= 8) {
      const [area, , , patron] = RESTAURANTE[i - 8];
      const dias = patron.split(" ").map((d) => hacerTurno(d === "-" ? [] : [...d].map((l) => ({ ini: LETRA[l][0], fin: LETRA[l][1], area })), LUGARES[0]));
      e.horarios[id] = Object.fromEntries(["2027-01-04", "2027-01-11"].map((l) => [l, { dias, actualizado: instante(sumaDias(l, -3), 1020) }]));
      return;
    }
    const ini = [8, 8, 7, 7, 8, 22, 8, 9][i] * 60, lugar = LUGARES[i % 4 === 3 ? 1 : 0];
    const normal: Turno[] = [0, 1, 2, 3, 4, 5, 6].map((d) => (d === 6 ? null : { ini, fin: ini + (d === 5 ? 6 : i === 5 ? 8 : 9) * 60, lugar }));
    e.horarios[id] = Object.fromEntries(["2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18"].filter((l) => i < 7 || l >= "2027-01-11").map((l) => [l, { dias: i === 7 && l === "2027-01-11" ? normal.map((t, d) => (d < 3 ? null : t)) : normal, actualizado: instante(sumaDias(l, -3), 1020) }]));
  });
  // Los demás: días completos, para que RH vea historiales creíbles.
  INICIALES.forEach(([id], i) => {
    if (id === YO || i === 7) return;
    for (let f = "2027-01-04"; f < HOY; f = sumaDias(f, 1)) {
      const t = e.horarios[id][lunesDe(f)].dias![diasEntre(lunesDe(f), f)];
      if (!t || (id === "D002" && f === "2027-01-13") || (id === "D007" && f === "2027-01-12")) continue;
      const poner = (tipo: TipoMarca, min: number) => e.marcas.push({ id: e.sig++, emp: id, fecha: f, tipo, min, estado: "ok" });
      for (const b of corridos(t)) {
        poner("entrada", b.ini + ((i * 3 + diasEntre("2027-01-04", f)) % 7));
        if (b.fin - b.ini > 360) { poner("ini_descanso", b.ini + 300); poner("fin_descanso", b.ini + 360); }
        poner("salida", b.fin + ((i * 5 + diasEntre("2027-01-04", f)) % 9));
      }
    }
  });
  const jornada = (fecha: string, ...mins: number[]) => (["entrada", "ini_descanso", "fin_descanso", "salida"] as const).forEach((tipo, i) => {
    if (mins[i]) e.marcas.push({ id: e.sig++, emp: YO, fecha, tipo, min: mins[i], estado: "ok" });
  });
  e.marcas.push({ id: e.sig++, emp: "D003", fecha: HOY, tipo: "entrada", min: 418, estado: "ok" }); // Diego (D004) no ha llegado
  jornada("2027-01-04", 483, 780, 840, 1023);
  jornada("2027-01-05", 480, 780, 840, 1020);
  jornada("2027-01-06", 482, 780, 840, 1082);
  jornada("2027-01-07", 485, 780, 840, 1025);
  jornada("2027-01-09", 484, 0, 0, 844); // el viernes 8 faltó
  jornada("2027-01-11", 485, 780, 840, 1025);
  jornada("2027-01-12", 482, 780, 840, 1142);
  jornada("2027-01-13", 490, 780, 840); // sin salida
  e.marcas.push({ id: 88, emp: "D007", fecha: "2027-01-12", tipo: "entrada", min: 478, estado: "ok" });
  e.marcas.push({ id: 89, emp: "D002", fecha: "2027-01-13", tipo: "salida", min: 1022, estado: "ok" });
  e.marcas.push({ id: 90, emp: "D002", fecha: "2027-01-13", tipo: "entrada", min: 481, estado: "por_revisar", nota: "A 300 m de Plaza Demo" });
  e.peticiones = [
    { id: 91, emp: "D002", tipo: "zona", fecha: "2027-01-13", creada: instante("2027-01-13", 481), motivo: "Entré por el estacionamiento", marca: "entrada", min: 481, marcaId: 90, estado: "pendiente" },
    { id: 92, emp: "D007", tipo: "correccion", fecha: "2027-01-12", creada: instante("2027-01-12", 1100), motivo: "Se apagó mi celular", marca: "salida", min: 1020, estado: "pendiente" },
    { id: 93, emp: YO, tipo: "correccion", fecha: "2027-01-06", creada: instante("2027-01-07", 490), motivo: "Me quedé a cubrir a una compañera", marca: "salida", min: 1082, estado: "aprobada", respuesta: "Confirmado con tu supervisora.", resuelta: instante("2027-01-07", 660) },
  ];
  e.peticiones.push({ id: 96, emp: "D011", tipo: "correccion", fecha: "2027-01-13", creada: instante("2027-01-13", 1330), motivo: "Me quedé a cerrar parrilla", marca: "salida", min: 1300, estado: "pendiente" });
  e.prestamos = [{ id: 97, emp: "D023", aArea: "postres", fecha: "2027-01-17", turno: "780-1140", estado: "pendiente", creado: instante("2027-01-13", 1100) }];
  e.cobertura = {
    cortes: { "540-900": [1, 1, 1, 1, 1, 0, 0], "780-1140": [1, 1, 1, 1, 1, 2, 2], "900-1260": [1, 2, 2, 2, 2, 3, 3], "1140-1440": [2, 1, 2, 3, 2, 3, 2] },
    postres: { "540-900": [1, 1, 1, 1, 1, 1, 1], "780-1140": [1, 2, 1, 1, 2, 2, 2], "900-1260": [1, 1, 1, 2, 1, 1, 1] },
    desayunos: { "420-780": [2, 3, 2, 3, 3, 3, 3], "540-900": [2, 1, 2, 1, 2, 2, 2] },
    comisariato: { "420-780": [2, 2, 1, 2, 2, 2, 1], "540-900": [0, 1, 1, 1, 1, 1, 1], "780-1140": [2, 2, 1, 2, 1, 1, 2] },
  };
  e.avisos = [
    { id: 94, titulo: "Junta de seguridad el viernes", texto: "Nos vemos el viernes 15 a las 8:30 a.m. en la entrada principal. Dura 20 minutos y cuenta como tiempo trabajado.", importante: true, creado: instante("2027-01-13", 960), leidos: ["D001", "D003", "D004"] },
    { id: 95, titulo: "Llegaron los uniformes nuevos", texto: "Pregunta a tu supervisora cuándo recoger el tuyo.", importante: false, creado: instante("2027-01-11", 600), leidos: ["D001", "D002", "D003", "D004", YO, "D006"] },
  ];
  e.empleados.forEach(({ id }, i) => {
    const t = instante("2027-01-04", 420 + i * 6);
    e.accesos[id] = i !== 7 ? { celulares: [{ nombre: i % 3 ? "Android, Chrome" : "iPhone, Safari", desde: t }], documentos: t } : { celulares: [] };
  });
  e.accesos.D008.invitacion = { codigo: "418205", vence: instante(HOY, 1200) };
  e.empleados.forEach(({ id }, i) => {
    e.pedidos[id] = i < 8 ? ["curp", "fiscal", "domicilio"] : [];
    const doc = (tipo: TipoDoc, por: Documento["por"], t: number) => e.documentos.push({ id: e.sig++, emp: id, tipo, nombre: `${TIPOS_DOC[tipo]}.pdf`, por, t, estado: "aceptado" });
    if (i !== 7) doc("contrato", "rh", instante("2027-01-04", 540));
    if (i < 7) doc("curp", "trabajador", instante("2027-01-05", 600));
    if (i < 4) { doc("fiscal", "trabajador", instante("2027-01-05", 605)); doc("domicilio", "rh", instante("2027-01-06", 700)); }
  });
  return e;
}

/* ---------- Almacén ---------- */

const CLAVE = "xayac-prototipo-8";
const SEMILLA = inicial();
let actual = SEMILLA;
let leido = false;
const oyentes = new Set<() => void>();

function leer() {
  if (!leido) {
    leido = true;
    try {
      const guardado = localStorage.getItem(CLAVE);
      if (guardado) actual = JSON.parse(guardado) as Estado;
    } catch { /* sin almacenamiento: se queda en memoria */ }
  }
  return actual;
}

export function cambiar(fn: (e: Estado) => void) {
  const e = structuredClone(leer());
  fn(e);
  actual = e;
  try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* ídem */ }
  oyentes.forEach((f) => f());
}

export function useTienda() {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, leer, () => SEMILLA);
}

export const notificar = (e: Estado, emp: string, texto: string, ir: Destino, t = e.ahora, recordatorio = false) =>
  e.notificaciones.push({ id: e.sig++, emp, t, texto, ir, recordatorio });

/* ---------- Consultas ---------- */

/** `pares`: cada entrada con su salida; hay más de uno en los dobles con hueco. `salida` falta mientras siga adentro. */
export type Jornada = { entrada?: Marca; salida?: Marca; pares: { entrada: Marca; salida?: Marca }[]; descansos: { ini: number; fin?: number }[]; marcas: Marca[] };

export function jornadaDe(e: Estado, emp: string, fecha: string): Jornada {
  const marcas = e.marcas.filter((m) => m.emp === emp && m.fecha === fecha).sort((a, b) => a.min - b.min || a.id - b.id);
  const validas = marcas.filter((m) => m.estado === "ok" || m.estado === "por_revisar");
  const descansos: Jornada["descansos"] = [];
  for (const m of validas) {
    if (m.tipo === "ini_descanso") descansos.push({ ini: m.min });
    const abierto = descansos.at(-1);
    if (m.tipo === "fin_descanso" && abierto && abierto.fin === undefined) abierto.fin = m.min;
  }
  const pares: Jornada["pares"] = [];
  for (const m of validas) {
    const ultimo = pares.at(-1);
    if (m.tipo === "entrada" && (!ultimo || ultimo.salida)) pares.push({ entrada: m });
    if (m.tipo === "salida" && ultimo) ultimo.salida = m;
  }
  return { entrada: pares[0]?.entrada, salida: pares.at(-1)?.salida, pares, descansos, marcas };
}

/** La marca que cuenta hoy para ese tipo (si hay varios descansos, la más cercana a la hora pedida). */
export function marcaVigente(e: Estado, emp: string, fecha: string, tipo: TipoMarca, cerca?: number) {
  const todas = jornadaDe(e, emp, fecha).marcas.filter((m) => m.tipo === tipo && (m.estado === "ok" || m.estado === "por_revisar"));
  if (cerca !== undefined) return todas.sort((a, b) => Math.abs(a.min - cerca) - Math.abs(b.min - cerca))[0];
  return tipo === "salida" ? todas.at(-1) : todas[0];
}

export const turnoDe = (e: Estado, emp: string, fecha: string): Turno => {
  const lunes = lunesDe(fecha);
  return e.horarios[emp]?.[lunes]?.dias?.[diasEntre(lunes, fecha)] ?? null;
};

const CIERRE = 1380; // turnos que terminan a las 11 p.m. o después: la salida puede caer pasada la medianoche
export const esNocturno = (t: Turno) => !!t && t.fin > DIA;

/**
 * La jornada en curso y el minuto dentro de ella. Normalmente es el día de hoy; si el horario de ayer
 * era nocturno, la madrugada sigue contando para ayer.
 */
export function jornadaActual(e: Estado, emp: string) {
  const hoy = fechaDe(e.ahora), ayer = sumaDias(hoy, -1), turno = turnoDe(e, emp, ayer);
  if (turno && turno.fin >= CIERRE && !jornadaDe(e, emp, hoy).entrada) {
    const { entrada, salida } = jornadaDe(e, emp, ayer), min = e.ahora - instante(ayer), siguiente = turnoDe(e, emp, hoy);
    const porEntrar = siguiente && min - DIA >= siguiente.ini - 60;
    const sigue = salida ? min < salida.min + 120 : entrada ? min < turno.fin + ESPERA_NOCTURNA : min < turno.fin;
    if (sigue && !porEntrar) return { fecha: ayer, min };
  }
  return { fecha: hoy, min: minDe(e.ahora) };
}

/** Pasa una hora escrita ("6:00") a minutos de esa jornada: en un turno nocturno, la madrugada es del día siguiente. */
export function enJornada(e: Estado, emp: string, fecha: string, min: number) {
  const t = turnoDe(e, emp, fecha);
  return t && t.fin >= CIERRE && min < t.ini - 240 ? min + DIA : min;
}

export function hacerTurno(tramos: Tramo[], lugar: string): Turno {
  if (!tramos.length) return null;
  const orden = [...tramos].sort((a, b) => a.ini - b.ini);
  return { ini: orden[0].ini, fin: Math.max(...orden.map((t) => t.fin)), lugar, tramos: orden };
}
export function tramosDe(t: Turno): Tramo[] { return t ? t.tramos ?? [{ ini: t.ini, fin: t.fin }] : []; }
/** Los turnos del día, uniendo los que van seguidos (7 a 1 y 1 a 7 se checan como uno solo). */
export function corridos(t: Turno) {
  const r: { ini: number; fin: number }[] = [];
  for (const x of tramosDe(t)) { const u = r.at(-1); if (u && x.ini <= u.fin) u.fin = Math.max(u.fin, x.fin); else r.push({ ini: x.ini, fin: x.fin }); }
  return r;
}
export const textoTurno = (t: Turno) => corridos(t).map((x) => `${hora(x.ini)} a ${hora(x.fin)}`).join(" y ");
/** Lo que hace ese día si no es lo de siempre: "Cajera". */
export const funcionesDe = (t: Turno) => [...new Set(tramosDe(t).map((x) => x.funcion).filter(Boolean))].join(" y ");
export const esDoble = (t: Turno) => tramosDe(t).length > 1;
export const areaDe = (e: Estado, id?: string) => e.areas.find((a) => a.id === id)?.nombre ?? "";

/** Minutos de trabajo de un día; a cada turno de más de 6 h se le descuenta 1 h de comida. */
export const minutosTurno = (t: Turno) => tramosDe(t).reduce((s, x) => s + x.fin - x.ini - (x.fin - x.ini > 360 ? 60 : 0), 0);

export type EstadoDia = "completo" | "en_turno" | "sin_salida" | "falta" | "justificada" | "sin_registro" | "descanso";

export function resumenDia(e: Estado, emp: string, fecha: string) {
  const enCurso = jornadaActual(e, emp), activa = fecha === enCurso.fecha, j = jornadaDe(e, emp, fecha), turno = turnoDe(e, emp, fecha);
  let estado: EstadoDia = turno ? "sin_registro" : "descanso", trabajado = 0;
  if (j.entrada) {
    estado = j.salida ? "completo" : activa ? "en_turno" : "sin_salida";
    const fin = j.salida?.min ?? (activa ? enCurso.min : null);
    if (fin !== null) trabajado = Math.max(0, j.pares.reduce((t, p) => t + (p.salida?.min ?? fin) - p.entrada.min, 0) - j.descansos.reduce((t, d) => t + (d.fin ?? fin) - d.ini, 0));
  } else if (turno && fecha < (empleadoDe(e, emp)?.baja ?? fechaDe(e.ahora)) && !activa && fecha >= INICIO_REGISTROS && fecha >= (e.empleados.find((x) => x.id === emp)?.ingreso ?? "")) {
    estado = e.peticiones.some((p) => p.emp === emp && p.fecha === fecha && p.tipo === "justificante" && p.estado === "aprobada") ? "justificada" : "falta";
  }
  return { fecha, j, turno, estado, trabajado };
}

/** En un doble con hueco, el turno que todavía le falta empezar. */
export function siguienteTurno(e: Estado, emp: string, fecha: string) {
  const j = jornadaDe(e, emp, fecha), b = corridos(turnoDe(e, emp, fecha))[j.pares.length];
  return j.salida && b && e.ahora < instante(fecha, b.fin) ? b : undefined;
}
/** A qué hora termina el turno en el que está ahora. */
export function finActual(e: Estado, emp: string, fecha: string) {
  const t = turnoDe(e, emp, fecha), c = corridos(t);
  return c[Math.max(0, jornadaDe(e, emp, fecha).pares.length - 1)]?.fin ?? t?.fin;
}

/** La última jornada que quedó sin salida y por la que aún no se pide corrección. */
export function salidaPendiente(e: Estado, emp: string) {
  const fecha = e.marcas.filter((m) => m.emp === emp && m.tipo === "entrada" && (m.estado === "ok" || m.estado === "por_revisar")).map((m) => m.fecha).sort().at(-1);
  if (!fecha || jornadaDe(e, emp, fecha).salida) return null;
  if (e.peticiones.some((p) => p.emp === emp && p.fecha === fecha && p.marca === "salida" && p.estado === "pendiente")) return null;
  const entrada = jornadaDe(e, emp, fecha).pares.at(-1)!.entrada;
  const fin = finActual(e, emp, fecha) ?? entrada.min + 540;
  return { fecha, fin, nocturno: fin >= SILENCIO[0], vencida: e.ahora >= instante(fecha, fin + RECORDAR_DESPUES), enPausa: (e.pausa[emp] ?? 0) > e.ahora };
}

const TOLERANCIA = 10; // minutos después de la entrada antes de contar como retardo
export type Situacion = "entre" | "turno" | "descanso" | "tarde" | "por_llegar" | "termino" | "falta" | "justificada" | "sin_salida" | "libre";
export const SITUACION: Record<Situacion, { texto: string; color: string }> = {
  entre: { texto: "Entre turnos", color: "azul" }, turno: { texto: "En turno", color: "verde" }, descanso: { texto: "En descanso", color: "azul" }, tarde: { texto: "No ha llegado", color: "ambar" }, por_llegar: { texto: "Por llegar", color: "gris" },
  termino: { texto: "Terminó", color: "gris" }, falta: { texto: "Falta", color: "rojo" }, justificada: { texto: "Falta justificada", color: "azul" }, sin_salida: { texto: "Sin salida", color: "ambar" }, libre: { texto: "Descansa", color: "gris" },
};

/** Cómo va una persona en una jornada, según la hora actual. */
export function situacion(e: Estado, emp: string, fecha: string) {
  const r = resumenDia(e, emp, fecha), ahora = e.ahora - instante(fecha), t = r.turno;
  const retardo = r.j.entrada && t && r.j.entrada.min > t.ini + TOLERANCIA ? r.j.entrada.min - t.ini : 0;
  const otro = siguienteTurno(e, emp, fecha);
  let clave: Situacion;
  if (otro) clave = ahora <= otro.ini + TOLERANCIA ? "entre" : "tarde";
  else if (r.j.entrada) clave = r.j.salida ? "termino" : r.estado !== "en_turno" ? "sin_salida" : r.j.descansos.some((d) => d.fin === undefined) ? "descanso" : "turno";
  else if (r.estado === "justificada") clave = "justificada";
  else if (!t) clave = "libre";
  else if (ahora <= t.ini + TOLERANCIA) clave = "por_llegar";
  else clave = ahora < t.fin ? "tarde" : "falta";
  return { ...r, clave, retardo, demora: clave === "tarde" ? ahora - (otro?.ini ?? t!.ini) : 0 };
}

/* ---------- Acciones del trabajador ---------- */

export function checar(emp: string, tipo: TipoMarca, motivo: string) {
  cambiar((e) => {
    const { fecha, min } = jornadaActual(e, emp), revisar = e.ubicacion !== "en_zona";
    const lugar = turnoDe(e, emp, fecha)?.lugar ?? LUGARES[0];
    const nota = e.ubicacion === "fuera" ? `A 300 m de ${lugar}` : e.ubicacion === "sin_gps" ? "Sin ubicación" : lugar;
    const id = e.sig++;
    e.marcas.push({ id, emp, fecha, tipo, min, estado: revisar ? "por_revisar" : "ok", nota, sinEnviar: !e.internet });
    if (revisar) e.peticiones.push({ id: e.sig++, emp, tipo: "zona", fecha, creada: e.ahora, motivo, marca: tipo, min, marcaId: id, estado: "pendiente" });
    delete e.pausa[emp];
  });
}

export const sigoTrabajando = (emp: string) => cambiar((e) => { e.pausa[emp] = e.ahora + RECORDAR_CADA; });

export function pedir(p: Pick<Peticion, "emp" | "tipo" | "fecha" | "motivo" | "marca" | "min" | "archivo" | "imagen">) {
  cambiar((e) => {
    const nueva: Peticion = { ...p, id: e.sig++, creada: e.ahora, estado: "pendiente" };
    // Si no había salida, la que propone cierra la jornada desde ya, "por revisar".
    if (p.tipo === "correccion" && p.marca === "salida" && p.min !== undefined && jornadaDe(e, p.emp, p.fecha).entrada && !jornadaDe(e, p.emp, p.fecha).salida) {
      nueva.marcaId = e.sig++;
      e.marcas.push({ id: nueva.marcaId, emp: p.emp, fecha: p.fecha, tipo: "salida", min: p.min, estado: "por_revisar", nota: "La agregaste tú" });
      delete e.pausa[p.emp];
    }
    e.peticiones.push(nueva);
  });
}

/** El trabajador ajusta la hora de una salida que todavía no revisa RH. */
export const cambiarSalidaPedida = (id: number, min: number, motivo: string) => cambiar((e) => {
  const p = e.peticiones.find((x) => x.id === id && x.estado === "pendiente"), m = e.marcas.find((x) => x.id === p?.marcaId);
  if (p && m) { p.min = m.min = min; p.motivo = motivo; }
});

export const leerAviso = (emp: string, id: number) => cambiar((e) => { const a = e.avisos.find((x) => x.id === id); if (a && !a.leidos.includes(emp)) a.leidos.push(emp); });
export const verNotificaciones = (emp: string) => cambiar((e) => { e.notificaciones.forEach((n) => { if (n.emp === emp) n.vista = true; }); });

/** Avisos que le tocan a una persona: los de toda la empresa y los de su área. */
export const avisosDe = (e: Estado, emp: string) => { const area = empleadoDe(e, emp).area; return e.avisos.filter((a) => !a.retirado && (!a.area || a.area === area)); };
export const darVisto = (id: number, ok: boolean, quien: string, nota: string) => cambiar((e) => { const p = e.peticiones.find((x) => x.id === id); if (p) p.visto = { ok, quien, nota }; });

/* ---------- Acciones de RH ---------- */

/** Horas finales que RH confirma al aprobar; lo que no cambia se deja igual. */
export type Ajustes = Partial<Record<TipoMarca, number>>;

export function resolver(id: number, aprobar: boolean, respuesta: string, ajustes: Ajustes = {}) {
  cambiar((e) => {
    const p = e.peticiones.find((x) => x.id === id);
    if (!p || p.estado !== "pendiente") return;
    Object.assign(p, { estado: aprobar ? "aprobada" : "rechazada", respuesta, resuelta: e.ahora });
    if (p.tipo === "documento") {
      const d = e.documentos.find((x) => x.id === p.docId);
      if (d) {
        if (aprobar) e.documentos.forEach((x) => { if (x.emp === d.emp && x.tipo === d.tipo && x.estado === "aceptado") x.estado = "reemplazado"; });
        Object.assign(d, { estado: aprobar ? "aceptado" : "rechazado", respuesta });
        anotar(e, p.emp, "RH", `${aprobar ? "Aceptó" : "Rechazó"} ${TIPOS_DOC[d.tipo]}`);
        notificar(e, p.emp, aprobar ? `Aceptaron tu documento: ${TIPOS_DOC[d.tipo]}.` : `Hay que volver a subir: ${TIPOS_DOC[d.tipo]}. ${respuesta}`, "documentos");
      }
      return;
    }
    const pedida = e.marcas.find((m) => m.id === p.marcaId);
    if (pedida) pedida.estado = aprobar ? "ok" : "rechazada";

    const cambios: string[] = [];
    if (aprobar && p.tipo !== "justificante") {
      const finales: Ajustes = p.tipo === "correccion" && p.marca && p.min !== undefined ? { [p.marca]: p.min, ...ajustes } : ajustes;
      for (const [tipo, min] of Object.entries(finales) as [TipoMarca, number][]) {
        const vigente = marcaVigente(e, p.emp, p.fecha, tipo, p.marca === tipo ? p.min : undefined);
        const distinta = p.marca === tipo ? min !== p.min : min !== vigente?.min;
        if (distinta) cambios.push(`${TEXTO_MARCA[tipo].toLowerCase()} ${hora(min)}`);
        if (vigente?.min === min) continue;
        if (vigente) {
          // La original no se borra: queda marcada como reemplazada.
          vigente.estado = "reemplazada";
          e.peticiones.forEach((x) => { if (x.marcaId === vigente.id && x.estado === "pendiente") Object.assign(x, { estado: "aprobada", respuesta: "Se corrigió con otra petición.", resuelta: e.ahora }); });
        }
        e.marcas.push({ id: e.sig++, emp: p.emp, fecha: p.fecha, tipo, min, estado: "ok", corregida: true });
      }
      if (cambios.length) p.ajuste = cambios.join(", ");
      if (pedida?.estado === "ok" && p.tipo === "correccion") pedida.corregida = true;
    }
    const que = { correccion: "Tu corrección", zona: "Tu checada fuera de zona", justificante: "Tu justificante" }[p.tipo];
    const como = p.tipo === "justificante" ? (aprobar ? "aceptado" : "rechazado") : aprobar ? "aprobada" : "rechazada";
    notificar(e, p.emp, `${que} del ${fechaCorta(p.fecha)} fue ${como}${cambios.length ? ` con cambios: ${cambios.join(", ")}` : "."}`, `dia:${p.fecha}`);
  });
}

export const publicarAviso = (titulo: string, texto: string, importante: boolean, area?: string) => cambiar((e) => {
  e.avisos.push({ id: e.sig++, titulo, texto, importante, area: area || undefined, creado: e.ahora, leidos: [] });
  if (importante) activos(e).filter((x) => !area || x.area === area).forEach(({ id }) => notificar(e, id, `Aviso importante: ${titulo}`, "hoy"));
});
export const retirarAviso = (id: number) => cambiar((e) => { const a = e.avisos.find((x) => x.id === id); if (a) a.retirado = true; });

export const celularActivo = (a: Acceso) => a.celulares.find((c) => !c.hasta);
export const invitacionVigente = (e: Estado, emp: string) => { const i = e.accesos[emp].invitacion; return i && i.vence > e.ahora ? i : undefined; };

function nuevaInvitacion(e: Estado, emp: string) {
  // En la app real el código lo genera el servidor, al azar.
  e.accesos[emp].invitacion = { codigo: String(100000 + ((e.sig++ * 7919 + e.ahora * 31) % 900000)), vence: e.ahora + DIA };
}
/** Código de un solo uso, por 24 h. El celular anterior sigue sirviendo hasta que se liga el nuevo. */
export const invitar = (emp: string) => cambiar((e) => nuevaInvitacion(e, emp));
/** Por robo o pérdida: ese celular deja de poder checar de inmediato. */
export const quitarCelular = (emp: string) => cambiar((e) => {
  const c = celularActivo(e.accesos[emp]);
  if (c) c.hasta = e.ahora;
  if (emp === e.yo) e.ingreso = true;
});
/** El trabajador terminó su primer ingreso: queda un solo celular activo. */
export const ligarCelular = (emp: string) => cambiar((e) => {
  const a = e.accesos[emp], previo = celularActivo(a);
  if (previo) previo.hasta = e.ahora;
  a.celulares.push({ nombre: "Android, Chrome", desde: e.ahora });
  a.documentos = e.ahora;
  delete a.invitacion;
});

/** Para abrir la ficha de alguien desde otra pantalla. */
let fichaPedida: string | null = null;
export const pedirFicha = (emp: string | null) => { fichaPedida = emp; };
export const fichaPorAbrir = () => fichaPedida;

/* ---------- Personal y expediente ---------- */

const anotar = (e: Estado, emp: string, quien: string, que: string) => e.bitacora.push({ t: e.ahora, emp, quien, que });
export const siguienteNumero = (e: Estado) => `D${String(Math.max(...e.empleados.map((x) => Number(x.id.slice(1)) || 0)) + 1).padStart(3, "0")}`;

export const darDeAlta = (x: Empleado, pedidos: TipoDoc[], semana: Turno[] | null) => cambiar((e) => {
  e.empleados.push(x);
  e.accesos[x.id] = { celulares: [] };
  e.pedidos[x.id] = pedidos;
  e.horarios[x.id] = {};
  if (semana) {
    const hoy = fechaDe(e.ahora), lunes = lunesDe(hoy), desde = x.ingreso > hoy ? x.ingreso : hoy;
    // Esta semana sólo cuentan los días que faltan desde que entra.
    for (const l of [lunes, sumaDias(lunes, 7)]) e.horarios[x.id][l] = { dias: semana.map((t, i) => (sumaDias(l, i) >= desde ? t : null)), actualizado: e.ahora };
  }
  nuevaInvitacion(e, x.id);
  anotar(e, x.id, "RH", "Dio de alta a la persona");
});
export const editarEmpleado = (x: Empleado) => cambiar((e) => { if (x.encargado && !empleadoDe(e, x.id).encargado) notificar(e, x.id, `Ahora eres encargado de ${areaDe(e, x.area)}. Ya puedes hacer el horario de tu equipo.`, "equipo"); Object.assign(empleadoDe(e, x.id), x); anotar(e, x.id, "RH", "Cambió sus datos"); });

/** No borra nada: deja de checar y sale de Horarios y Avisos; su historial y expediente se conservan. */
export const darDeBaja = (emp: string) => cambiar((e) => {
  if (activos(e).length < 2) return;
  empleadoDe(e, emp).baja = fechaDe(e.ahora);
  const c = celularActivo(e.accesos[emp]);
  if (c) c.hasta = e.ahora;
  delete e.accesos[emp].invitacion;
  if (e.yo === emp) { e.yo = (activos(e).find((x) => x.id === YO) ?? activos(e)[0]).id; e.ingreso = false; }
  anotar(e, emp, "RH", "Dio de baja a la persona");
});
export const reactivar = (emp: string) => cambiar((e) => { delete empleadoDe(e, emp).baja; anotar(e, emp, "RH", "Reactivó a la persona"); });

/** El documento vigente (o el último intento) de ese tipo. */
export const docDe = (e: Estado, emp: string, tipo: TipoDoc) => e.documentos.filter((d) => d.emp === emp && d.tipo === tipo && d.estado !== "reemplazado").at(-1);
export const docsPorEntregar = (e: Estado, emp: string) => e.pedidos[emp].filter((t) => { const d = docDe(e, emp, t); return !d || d.estado === "rechazado"; });

export const pedirDocumento = (emp: string, tipo: TipoDoc, si: boolean) => cambiar((e) => {
  e.pedidos[emp] = si ? [...e.pedidos[emp], tipo] : e.pedidos[emp].filter((t) => t !== tipo);
  if (si) notificar(e, emp, `RH te pidió un documento: ${TIPOS_DOC[tipo]}.`, "documentos");
});
/** Lo que sube RH queda aceptado; lo que sube el trabajador pasa a Peticiones. */
export const subirDocumento = (emp: string, tipo: TipoDoc, nombre: string, datos: string, por: Documento["por"]) => cambiar((e) => {
  const id = e.sig++;
  if (por === "rh") {
    e.documentos.forEach((x) => { if (x.emp === emp && x.tipo === tipo && x.estado === "aceptado") x.estado = "reemplazado"; });
    e.peticiones.forEach((p) => {
      const d = e.documentos.find((x) => x.id === p.docId);
      if (p.emp === emp && p.estado === "pendiente" && d?.tipo === tipo) { d.estado = "reemplazado"; Object.assign(p, { estado: "aprobada", respuesta: "RH subió otra copia.", resuelta: e.ahora }); }
    });
    notificar(e, emp, `RH agregó un documento: ${TIPOS_DOC[tipo]}.`, "documentos");
  } else e.peticiones.push({ id: e.sig++, emp, tipo: "documento", docId: id, fecha: fechaDe(e.ahora), creada: e.ahora, motivo: "", estado: "pendiente" });
  e.documentos.push({ id, emp, tipo, nombre, datos, por, t: e.ahora, estado: por === "rh" ? "aceptado" : "pendiente" });
  anotar(e, emp, por === "rh" ? "RH" : nombreDe(emp), `Subió ${TIPOS_DOC[tipo]}`);
});
export const anotarDescarga = (emp: string, quien: string, que: string) => cambiar((e) => anotar(e, emp, quien, `Descargó ${que}`));

/* ---------- Controles de la prueba ---------- */

/** Los demás empleados de ejemplo checan solos conforme avanza el reloj, para que RH vea movimiento. */
function simularEquipo(e: Estado, antes: number) {
  e.empleados.forEach(({ id: emp, relleno }, i) => {
    if (!relleno && !INICIALES.some(([x]) => x === emp)) return; // a quien se da de alta en la prueba no se le inventan checadas
    if (emp === YO || emp === e.yo || emp === e.encargado || !celularActivo(e.accesos[emp]) || empleadoDe(e, emp).baja) return;
    for (let f = sumaDias(fechaDe(antes), -1); f <= fechaDe(e.ahora); f = sumaDias(f, 1)) {
      const t = turnoDe(e, emp, f);
      if (!t || (emp === "D004" && f === "2027-01-14")) continue;
      for (const b of corridos(t)) {
        const plan: [TipoMarca, number][] = [["entrada", b.ini + ((i * 7 + diasEntre(INICIO_REGISTROS, f) * 5) % 16)], ...(b.fin - b.ini > 360 ? ([["ini_descanso", b.ini + 300], ["fin_descanso", b.ini + 360]] as [TipoMarca, number][]) : []), ["salida", b.fin + (i % 5)]];
        for (const [tipo, min] of plan) {
          const cuando = instante(f, min), hechas = e.marcas.filter((m) => m.emp === emp && m.fecha === f && m.min >= b.ini - 60 && m.min <= b.fin + 60);
          if (cuando > antes && cuando <= e.ahora && !hechas.some((m) => m.tipo === tipo) && (tipo === "entrada" || hechas.some((m) => m.tipo === "entrada"))) e.marcas.push({ id: e.sig++, emp, fecha: f, tipo, min, estado: "ok", nota: t.lugar });
        }
      }
    }
  });
}

export function avanzar(min: number) {
  cambiar((e) => {
    const antes = e.ahora;
    e.ahora += min;
    simularEquipo(e, antes);
    for (const { id } of activos(e)) {
      const p = salidaPendiente(e, id);
      if (!p) continue;
      // Si respondió "Sigo trabajando", las 2 horas cuentan desde esa respuesta.
      for (let t = e.pausa[id] ?? instante(p.fecha, p.fin + RECORDAR_DESPUES); t <= e.ahora; t += RECORDAR_CADA) {
        const m = minDe(t), callar = !p.nocturno && (m >= SILENCIO[0] || m < SILENCIO[1]);
        if (t > antes && !callar) notificar(e, id, `¿Olvidaste checar tu salida? Tu turno terminó a las ${hora(p.fin)}`, "hoy", t, true);
      }
    }
  });
}
export const irAManana = () => avanzar(DIA - minDe(leer().ahora) + 7 * 60 + 55);
export const ponerUbicacion = (u: Estado["ubicacion"]) => cambiar((e) => { e.ubicacion = u; });
export const ponerInternet = (si: boolean) => cambiar((e) => { e.internet = si; if (si) e.marcas.forEach((m) => { delete m.sinEnviar; }); });
/** Muestra u oculta el primer ingreso; si RH no ha mandado un código, crea uno para poder verlo. */
export const verIngreso = (si: boolean) => cambiar((e) => { e.ingreso = si; if (si && !invitacionVigente(e, e.yo)) nuevaInvitacion(e, e.yo); });
/** Cambia de trabajador; si no tiene celular ligado, empieza por el primer ingreso. */
export const verComo = (emp: string) => cambiar((e) => { e.yo = emp; e.ingreso = !celularActivo(e.accesos[emp]); });
const NOMBRES = ["Alma", "Benito", "Clara", "David", "Elsa", "Félix", "Gloria", "Iván", "Jimena", "Kevin", "Lucía", "Mario", "Nadia", "Oscar", "Paula", "Ramiro", "Silvia", "Teo", "Vera", "Yair"];
const APELLIDOS = ["Aguilar", "Bravo", "Cárdenas", "Duarte", "Escobar", "Flores", "Garza", "Herrera", "Juárez", "Lozano", "Medina", "Navarro", "Ortega", "Ponce", "Quiroz", "Rangel"];
/** Da de alta a una persona inventada, sin turnos, para probar cómo se acomoda. Devuelve su número y su área. */
export function agregarUno(area?: string) {
  let nuevo = { id: "", area: "" };
  cambiar((e) => {
    const k = e.empleados.length, donde = area ?? e.areas[k % e.areas.length].id, puestos = activos(e).filter((x) => x.area === donde && !x.encargado).map((x) => x.puesto);
    const id = siguienteNumero(e), libre = Array.from({ length: 320 }, (_, i) => `${NOMBRES[(k * 7 + i) % 20]} ${APELLIDOS[(k * 5 + i + Math.floor(i / 80)) % 16]}`).find((y) => !e.empleados.some((x) => x.nombre === y)) ?? `Persona ${id}`;
    e.empleados.push({ id, nombre: libre, puesto: puestos[k % (puestos.length || 1)] ?? "Auxiliar", area: donde, servicio: "", cliente: "", rostro: false, tallas: SIN_TALLAS, curp: "[CURP de ejemplo]", telefono: "", lugar: LUGARES[0], ingreso: fechaDe(e.ahora), relleno: true });
    e.accesos[id] = { celulares: [{ nombre: "Android, Chrome", desde: e.ahora }], documentos: e.ahora };
    e.pedidos[id] = [];
    e.horarios[id] = {};
    anotar(e, id, "RH", "Dio de alta a la persona");
    nuevo = { id, area: donde };
  });
  return nuevo;
}

/** Llena la empresa de ejemplo hasta tener `total` personas, repartidas en más áreas, para probarla en grande. */
export const llenarEmpresa = (total = 300) => cambiar((e) => {
  const bases = ["cortes", "postres", "desayunos", "comisariato"], sedes = ["Norte", "Sur", "Centro"], copia = <T,>(x: T): T => structuredClone(x);
  const nuevas = sedes.flatMap((s) => bases.map((b) => ({ id: `${b}-${s.toLowerCase()}`, nombre: `${areaDe(e, b)} ${s}`, base: b }))).filter((a) => !e.areas.some((x) => x.id === a.id));
  if (!nuevas.length) return;
  nuevas.forEach(({ id, nombre, base }) => { e.areas.push({ id, nombre }); e.cobertura[id] = Object.fromEntries(Object.entries(e.cobertura[base] ?? {}).map(([t, dias]) => [t, dias.map((n) => n * 4)])); });
  const cuantos = Math.max(0, total - activos(e).length), desde = Number(siguienteNumero(e).slice(1)), marcas = [...e.marcas];
  for (let k = 0; k < cuantos; k++) {
    const area = nuevas[k % nuevas.length], ronda = Math.floor(k / nuevas.length), modelos = RESTAURANTE.map(([a], i) => ({ a, id: INICIALES[i + 8][0] })).filter((x) => x.a === area.base);
    const de = modelos[ronda % modelos.length].id, m = empleadoDe(e, de), id = `D${String(desde + k).padStart(3, "0")}`, jefe = ronda === 0;
    e.empleados.push({ ...copia(m), id, nombre: `${NOMBRES[k % 20]} ${APELLIDOS[(k + Math.floor(k / 80)) % 16]}`, puesto: jefe || !m.encargado ? m.puesto : "Auxiliar", encargado: jefe || undefined, area: area.id, baja: undefined, relleno: true });
    e.accesos[id] = { ...copia(e.accesos[de]), invitacion: undefined };
    e.pedidos[id] = [];
    e.horarios[id] = Object.fromEntries(["2027-01-04", "2027-01-11"].map((l) => [l, { dias: (SEMILLA.horarios[de][l].dias ?? []).map((t) => hacerTurno(tramosDe(t).map((b) => ({ ...b, area: area.id })), LUGARES[0])), actualizado: SEMILLA.horarios[de][l].actualizado }]));
    marcas.filter((x) => x.emp === de && x.estado === "ok").forEach((x) => e.marcas.push({ ...x, id: e.sig++, emp: id }));
  }
});
export const reiniciar = () => cambiar((e) => { Object.assign(e, inicial()); });

export { semanaDe };
