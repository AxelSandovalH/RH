"use client";

// Armar horarios de muchas personas a la vez. Lo usan RH y los encargados de área.

import { TOPE_SEMANAL, activos, areaDe, cambiar, empleadoDe, hacerTurno, minutosTurno, notificar, tramosDe, turnoDe, type Estado, type Empleado, type Tramo, type Turno } from "./tienda";
import { diaCorto, diasEntre, duracion, fechaCorta, fechaDe, hora, lunesDe, semanaDe, sumaDias } from "./tiempo";

export const VACIA: Turno[] = Array(7).fill(null);
/** Quién manda la acción: RH publica siempre; el encargado, según la configuración de la empresa. */
export type Quien = "rh" | "encargado";

export const semanaEnCurso = (e: Estado, emp: string, lunes: string): Turno[] => { const s = e.horarios[emp]?.[lunes]; return s?.borrador ?? s?.dias ?? VACIA; };
export const equipoDe = (e: Estado, area: string | null) => activos(e).filter((x) => !area || x.area === area);
/** Gente de otras áreas que trabaja aquí al menos un turno de esa semana. */
export const prestadosA = (e: Estado, area: string | null, lunes: string) => (area ? activos(e).filter((x) => x.area !== area && semanaEnCurso(e, x.id, lunes).some((t) => tramosDe(t).some((b) => b.area === area))) : []);

/** "7-1", "9:30-3". */
export const corto = (t: { ini: number; fin: number }) => [t.ini, t.fin].map((m) => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}`).join("-");
export const encima = (a: { ini: number; fin: number }, b: { ini: number; fin: number }) => a.ini < b.fin && b.ini < a.fin;

function ponerBorrador(e: Estado, emp: string, lunes: string, dias: Turno[]) {
  const s = ((e.horarios[emp] ??= {})[lunes] ??= { dias: null });
  if (JSON.stringify(s.dias ?? VACIA) === JSON.stringify(dias)) delete s.borrador; else s.borrador = dias;
}

/**
 * Pone esos turnos a esas personas en esos días, en lugar de lo que tenían ([] es descanso).
 * Los días pasados y los turnos prestados a otra área no se tocan.
 * Devuelve cuántos días no se pudieron porque la persona ya está ocupada a esa hora.
 */
export function asignar(lunes: string, emps: string[], dias: number[], bloques: Tramo[]) {
  let choques = 0;
  cambiar((e) => {
    const hoy = fechaDe(e.ahora), fechas = semanaDe(lunes);
    for (const emp of emps) {
      const x = empleadoDe(e, emp), semana = [...semanaEnCurso(e, emp, lunes)];
      for (const i of dias) {
        if (fechas[i] < hoy) continue;
        const ajenos = tramosDe(semana[i]).filter((t) => t.area && t.area !== x.area);
        if (ajenos.some((a) => bloques.some((b) => encima(a, b)))) { choques++; continue; }
        semana[i] = hacerTurno([...bloques.map((b) => { const f = b.funcion?.trim(); return { ini: b.ini, fin: b.fin, area: x.area, ...(f && f !== x.puesto ? { funcion: f } : {}) }; }), ...ajenos], x.lugar);
      }
      ponerBorrador(e, emp, lunes, semana);
    }
  });
  return choques;
}

export type Celda = [emp: string, dia: number];
/**
 * Rellena celdas con un turno ya elegido (null es descanso). "poner" reemplaza, "sumar" hace doble y "quitar" quita solo ese turno.
 * Devuelve cuántas no se pudieron porque la persona ya está ocupada a esa hora.
 */
export function rellenar(lunes: string, celdas: Celda[], turno: { ini: number; fin: number } | null, modo: "poner" | "sumar" | "quitar") {
  let choques = 0;
  cambiar((e) => {
    const hoy = fechaDe(e.ahora), fechas = semanaDe(lunes);
    for (const [emp, i] of celdas) {
      if (fechas[i] < hoy) continue;
      const x = empleadoDe(e, emp), semana = [...semanaEnCurso(e, emp, lunes)], todos = tramosDe(semana[i]).map((t) => ({ ...t, area: t.area ?? x.area }));
      const ajenos = todos.filter((t) => t.area !== x.area), propios = todos.filter((t) => t.area === x.area), es = (t: Tramo) => !!turno && t.ini === turno.ini && t.fin === turno.fin;
      let quedan: Tramo[] = [];
      if (turno && modo === "quitar") quedan = propios.filter((t) => !es(t));
      else if (turno) {
        if (propios.some(es) && (modo === "sumar" || propios.length === 1)) continue;
        const otros = modo === "sumar" ? propios : [];
        if ([...otros, ...ajenos].some((t) => encima(t, turno))) { choques++; continue; }
        quedan = [...otros, { ini: turno.ini, fin: turno.fin, area: x.area }];
      }
      semana[i] = hacerTurno([...quedan, ...ajenos], x.lugar);
      ponerBorrador(e, emp, lunes, semana);
    }
  });
  return choques;
}

/* ---------- Llenar turnos con gente ---------- */

/** Quiénes trabajan ese turno ese día en el área (o en toda la empresa). */
export const enTurno = (e: Estado, area: string | null, lunes: string, dia: number, t: { ini: number; fin: number }) =>
  [...equipoDe(e, area), ...prestadosA(e, area, lunes)].flatMap((x) => { const b = tramosDe(semanaEnCurso(e, x.id, lunes)[dia]).find((y) => y.ini === t.ini && y.fin === t.fin && (!area || (y.area ?? x.area) === area)); return b ? [{ x, b }] : []; });

export type Candidato = { x: Empleado; libre: boolean; bloqueado: boolean; horas: number; nota: string };
/** Quién podría cubrir un turno: primero los libres y, entre ellos, los que llevan menos horas en la semana. */
export function candidatos(e: Estado, area: string | null, lunes: string, p: { ini: number; fin: number; dia: number }): Candidato[] {
  return equipoDe(e, area).map((x) => {
    const semana = semanaEnCurso(e, x.id, lunes), otros = tramosDe(semana[p.dia]).filter((b) => b.ini !== p.ini || b.fin !== p.fin), choca = otros.find((b) => encima(b, p));
    const bloqueado = !!choca?.area && choca.area !== x.area, horas = semana.reduce((t, d) => t + minutosTurno(d), 0);
    const antes = p.dia ? semana[p.dia - 1] : turnoDe(e, x.id, sumaDias(lunes, -1)), luego = semana[p.dia + 1];
    const nota = bloqueado ? `Apoya en ${areaDe(e, choca!.area)} de ${hora(choca!.ini)} a ${hora(choca!.fin)}`
      : choca ? `Está de ${hora(choca.ini)} a ${hora(choca.fin)}; se cambiaría a este`
      : otros.length ? `Quedaría doble con ${otros.map(corto).join(" y ")}`
      : antes && p.ini + 1440 - antes.fin < DESCANSO_MINIMO ? `Un día antes sale a las ${hora(antes.fin)}`
      : luego && luego.ini + 1440 - p.fin < DESCANSO_MINIMO ? `Al otro día entra a las ${hora(luego.ini)}`
      : semana.every((d, i) => i === p.dia || d) ? "Se quedaría sin día de descanso" : "";
    return { x, libre: !otros.length, bloqueado, horas, nota };
  }).sort((a, b) => Number(b.libre) - Number(a.libre) || Number(!!a.nota) - Number(!!b.nota) || a.horas - b.horas);
}

export type CambioPlazas = { turno: { ini: number; fin: number }; dia: number; dias: number[]; poner: string[]; quitar: string[]; pide: number };
/** Deja a esa gente en el turno. El día elegido reemplaza lo que choque; al repetir en otros días, quien ya está ocupado no se mueve. */
export function llenarTurno(lunes: string, area: string | null, c: CambioPlazas) {
  let ocupados = 0;
  cambiar((e) => {
    const hoy = fechaDe(e.ahora), fechas = semanaDe(lunes), id = `${c.turno.ini}-${c.turno.fin}`, pide = ((e.cobertura[area ?? "*"] ??= {})[id] ??= Array(7).fill(0));
    pide[c.dia] = c.pide;
    for (const emp of [...c.quitar, ...c.poner]) {
      const x = empleadoDe(e, emp), semana = [...semanaEnCurso(e, emp, lunes)], entra = c.poner.includes(emp);
      for (const i of c.dias) {
        if (fechas[i] < hoy) continue;
        const todos = tramosDe(semana[i]).map((b) => ({ ...b, area: b.area ?? x.area })), es = (b: Tramo) => b.ini === c.turno.ini && b.fin === c.turno.fin && b.area === x.area;
        if (entra === todos.some(es)) continue;
        if (!entra) { semana[i] = hacerTurno(todos.filter((b) => !es(b)), x.lugar); continue; }
        const chocan = todos.filter((b) => encima(b, c.turno));
        if (chocan.length && (i !== c.dia || chocan.some((b) => b.area !== x.area))) { ocupados++; continue; }
        semana[i] = hacerTurno([...todos.filter((b) => !chocan.includes(b)), { ini: c.turno.ini, fin: c.turno.fin, area: x.area }], x.lugar);
      }
      ponerBorrador(e, emp, lunes, semana);
    }
  });
  return ocupados;
}

export type Foto = Record<string, Turno[]>;
export const fotoDe = (e: Estado, emps: string[], lunes: string): Foto => Object.fromEntries(emps.map((id) => [id, semanaEnCurso(e, id, lunes)]));
export const restaurar = (lunes: string, foto: Foto, cobertura?: Estado["cobertura"]) => cambiar((e) => { if (cobertura) e.cobertura = cobertura; for (const [emp, dias] of Object.entries(foto)) ponerBorrador(e, emp, lunes, dias); });

/** Pone una semana ya hecha, respetando los días pasados y lo prestado. */
function aplicar(e: Estado, emp: string, lunes: string, dias: Turno[]) {
  const hoy = fechaDe(e.ahora), x = empleadoDe(e, emp), actual = semanaEnCurso(e, emp, lunes);
  ponerBorrador(e, emp, lunes, semanaDe(lunes).map((f, i) => {
    if (f < hoy) return actual[i];
    const ajenos = tramosDe(actual[i]).filter((t) => t.area && t.area !== x.area);
    const propios = tramosDe(dias[i]).filter((t) => (!t.area || t.area === x.area) && !ajenos.some((a) => encima(a, t))).map((t) => ({ ini: t.ini, fin: t.fin, area: x.area, funcion: t.funcion }));
    return hacerTurno([...propios, ...ajenos], x.lugar);
  }));
}
export const copiarSemana = (area: string | null, lunes: string) => cambiar((e) => {
  for (const x of equipoDe(e, area)) { const previa = semanaEnCurso(e, x.id, sumaDias(lunes, -7)); if (previa.some(Boolean)) aplicar(e, x.id, lunes, previa); }
});
export const guardarPlantilla = (area: string | null, lunes: string, nombre: string) => cambiar((e) => {
  e.plantillas.push({ id: e.sig++, area: area ?? "*", nombre, dias: fotoDe(e, equipoDe(e, area).map((x) => x.id), lunes) });
});
export const usarPlantilla = (id: number, lunes: string) => cambiar((e) => {
  const p = e.plantillas.find((x) => x.id === id);
  if (p) for (const [emp, dias] of Object.entries(p.dias)) { const x = empleadoDe(e, emp); if (x && !x.baja) aplicar(e, emp, lunes, dias); }
});

export const crearTurno = (ini: number, fin: number) => cambiar((e) => { const id = `${ini}-${fin}`; if (!e.turnos.some((t) => t.id === id)) { e.turnos.push({ id, ini, fin }); e.turnos.sort((a, b) => a.ini - b.ini || a.fin - b.fin); } });
export const crearArea = (nombre: string) => cambiar((e) => { e.areas.push({ id: `area${e.sig++}`, nombre }); });
export const pedirGente = (area: string | null, turno: string, dia: number, cuantos: number) => cambiar((e) => { const c = ((e.cobertura[area ?? "*"] ??= {})[turno] ??= Array(7).fill(0)); c[dia] = Math.max(0, cuantos); });
export const ponerVistoBueno = (si: boolean) => cambiar((e) => { e.vistoBueno = si; });

/** Turnos que se usan o se necesitan en el área esa semana, con los que hay y los que faltan por día. */
export function cobertura(e: Estado, area: string | null, lunes: string) {
  const gente = [...equipoDe(e, area), ...prestadosA(e, area, lunes)].map((x) => ({ x, dias: semanaEnCurso(e, x.id, lunes) })), pedido = e.cobertura[area ?? "*"] ?? {};
  return e.turnos.map((t) => ({
    t, dias: [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      hay: gente.filter(({ x, dias }) => tramosDe(dias[i]).some((b) => b.ini === t.ini && b.fin === t.fin && (!area || (b.area ?? x.area) === area))).length, pide: pedido[t.id]?.[i] ?? 0,
    })),
  })).filter((f) => f.dias.some((d) => d.hay || d.pide));
}
export const huecos = (e: Estado, area: string | null, lunes: string) => cobertura(e, area, lunes).flatMap((f) => f.dias.map((d, i) => ({ t: f.t, i, falta: d.pide - d.hay }))).filter((h) => h.falta > 0 && semanaDe(lunes)[h.i] >= fechaDe(e.ahora));

const DESCANSO_MINIMO = 10 * 60;
/** Cosas que conviene revisar antes de publicar. No impiden publicar. */
export function revisar(e: Estado, area: string | null, lunes: string) {
  const r: { emp: string; nombre: string; texto: string }[] = [], fechas = semanaDe(lunes);
  for (const x of equipoDe(e, area)) {
    const dias = semanaEnCurso(e, x.id, lunes), total = dias.reduce((t, d) => t + minutosTurno(d), 0), avisa = (texto: string) => r.push({ emp: x.id, nombre: x.nombre, texto });
    if (total > TOPE_SEMANAL) avisa(`${duracion(total)} en la semana, pasa de ${duracion(TOPE_SEMANAL)}`);
    if (dias.every(Boolean)) avisa("no tiene día de descanso");
    dias.forEach((d, i) => {
      if (minutosTurno(d) >= 720) avisa(`${duracion(minutosTurno(d))} el ${diaCorto(fechas[i]).toLowerCase()}`);
      const antes = i ? dias[i - 1] : turnoDe(e, x.id, sumaDias(lunes, -1));
      if (d && antes && d.ini + 1440 - antes.fin < DESCANSO_MINIMO) avisa(`sale a las ${hora(antes.fin)} y entra el ${diaCorto(fechas[i]).toLowerCase()} a las ${hora(d.ini)}`);
    });
  }
  return r;
}

export function estadoArea(e: Estado, area: string | null, lunes: string): "publicado" | "cambios" | "revision" | "incompleto" | "vacio" {
  const equipo = equipoDe(e, area);
  if (e.porAprobar.some((p) => p.area === area && p.lunes === lunes)) return "revision";
  if (equipo.some((x) => e.horarios[x.id]?.[lunes]?.borrador)) return "cambios";
  const con = equipo.filter((x) => e.horarios[x.id]?.[lunes]?.dias).length;
  return !con ? "vacio" : con === equipo.length ? "publicado" : "incompleto"; // incompleto: entró alguien después de publicar
}

/** Publica lo pendiente del área y avisa a cada persona. Con visto bueno activado, el encargado sólo lo manda a RH. */
export const publicarArea = (area: string | null, lunes: string, quien: Quien) => cambiar((e) => {
  if (quien === "encargado" && e.vistoBueno && area) {
    if (!e.porAprobar.some((p) => p.area === area && p.lunes === lunes)) e.porAprobar.push({ area, lunes });
    return;
  }
  e.porAprobar = e.porAprobar.filter((p) => p.lunes !== lunes || (area !== null && p.area !== area));
  for (const x of [...equipoDe(e, area), ...prestadosA(e, area, lunes)]) {
    const s = ((e.horarios[x.id] ??= {})[lunes] ??= { dias: null });
    if (!s.borrador && s.dias) continue;
    const nuevo = !s.dias;
    s.dias = s.borrador ?? VACIA;
    delete s.borrador;
    s.actualizado = e.ahora;
    notificar(e, x.id, `${nuevo ? "Ya está tu horario" : "Cambió tu horario"} de la semana del ${fechaCorta(lunes)}.`, "horario");
  }
});
export const regresarArea = (area: string, lunes: string) => cambiar((e) => {
  e.porAprobar = e.porAprobar.filter((p) => p.area !== area || p.lunes !== lunes);
  activos(e).filter((x) => x.area === area && x.encargado).forEach((x) => notificar(e, x.id, `RH te regresó el horario de la semana del ${fechaCorta(lunes)} para revisarlo.`, "equipo"));
});

/* ---------- Préstamos entre áreas ---------- */

/** Si la persona ya trabaja a esa hora ese día, dice dónde. */
export function ocupado(e: Estado, emp: string, fecha: string, t: { ini: number; fin: number }) {
  const lunes = lunesDe(fecha), x = empleadoDe(e, emp), b = tramosDe(semanaEnCurso(e, emp, lunes)[diasEntre(lunes, fecha)]).find((y) => encima(y, t));
  return b ? `${areaDe(e, b.area ?? x.area)}, ${corto(b)}` : "";
}
export const pedirPrestamo = (emp: string, aArea: string, fecha: string, turno: string) => cambiar((e) => {
  e.prestamos.push({ id: e.sig++, emp, aArea, fecha, turno, estado: "pendiente", creado: e.ahora });
  activos(e).filter((x) => x.area === empleadoDe(e, emp).area && x.encargado).forEach((x) => notificar(e, x.id, `${areaDe(e, aArea)} te pide prestado a ${empleadoDe(e, emp).nombre} el ${fechaCorta(fecha)}.`, "equipo"));
});
export const responderPrestamo = (id: number, si: boolean) => cambiar((e) => {
  const p = e.prestamos.find((x) => x.id === id), t = e.turnos.find((x) => x.id === p?.turno);
  if (!p || !t) return;
  p.estado = si ? "aceptado" : "rechazado";
  const x = empleadoDe(e, p.emp), lunes = lunesDe(p.fecha), i = diasEntre(lunes, p.fecha);
  activos(e).filter((y) => y.area === p.aArea && y.encargado).forEach((y) => notificar(e, y.id, `${si ? "Aceptaron prestarte" : "No pueden prestarte"} a ${x.nombre} el ${fechaCorta(p.fecha)}.`, "equipo"));
  if (!si) return;
  const s = ((e.horarios[p.emp] ??= {})[lunes] ??= { dias: null }), con = (dias: Turno[]) => dias.map((d, k) => (k === i ? hacerTurno([...tramosDe(d).map((b) => ({ ...b, area: b.area ?? x.area })), { ini: t.ini, fin: t.fin, area: p.aArea }], x.lugar) : d));
  if (s.borrador) s.borrador = con(s.borrador);
  if (s.dias) { s.dias = con(s.dias); s.actualizado = e.ahora; notificar(e, p.emp, `Cambió tu horario: el ${fechaCorta(p.fecha)} apoyas en ${areaDe(e, p.aArea)}, de ${hora(t.ini)} a ${hora(t.fin)}`, "horario"); }
  else if (!s.borrador) s.borrador = con(VACIA);
});
