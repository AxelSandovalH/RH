"use server";

import { revalidatePath } from "next/cache";
import { requireRH } from "@/lib/auth";
import { esFecha } from "@/lib/asistencia";
import { createClient } from "@/lib/supabase/server";
import type { ResultadoAccion } from "../empleados/acciones";

const HORA = /^\d{2}:\d{2}$/;

export async function crearHorario(_prev: ResultadoAccion, form: FormData): Promise<ResultadoAccion> {
  await requireRH();
  const nombre = String(form.get("nombre") ?? "").trim();
  const entrada = String(form.get("hora_entrada"));
  const salida = String(form.get("hora_salida"));
  const dias = form.getAll("dias").map(Number);
  const tolerancia = Number(form.get("tolerancia_min"));
  if (!nombre || !HORA.test(entrada) || !HORA.test(salida)) return { ok: false, mensaje: "Faltan el nombre o las horas" };
  if (salida <= entrada) return { ok: false, mensaje: "La salida debe ser después de la entrada, el mismo día" };
  if (!dias.length) return { ok: false, mensaje: "Elige al menos un día" };
  if (!Number.isInteger(tolerancia) || tolerancia < 0 || tolerancia > 120) return { ok: false, mensaje: "La tolerancia va de 0 a 120 minutos" };

  const supabase = await createClient();
  const { error } = await supabase.from("horarios").insert({ nombre, hora_entrada: entrada, hora_salida: salida, dias, tolerancia_min: tolerancia });
  if (error) return { ok: false, mensaje: error.code === "23505" ? "Ya hay un horario con ese nombre" : "No se pudo guardar. Intenta de nuevo." };
  revalidatePath("/admin", "layout");
  return { ok: true, mensaje: `Horario ${nombre} creado` };
}

/** Asigna un horario a partir de una fecha; lo anterior conserva el que tenía. */
export async function asignarHorario(_prev: ResultadoAccion, form: FormData): Promise<ResultadoAccion> {
  await requireRH();
  const desde = String(form.get("desde"));
  const empleados = form.getAll("id_empleado").map(String);
  if (!esFecha(desde)) return { ok: false, mensaje: "Elige desde qué día aplica" };
  if (!empleados.length) return { ok: false, mensaje: "Elige al menos una persona" };

  const horario_id = String(form.get("horario_id") ?? "") || null;
  const supabase = await createClient();
  const { error } = await supabase
    .from("asignaciones_horario")
    .upsert(empleados.map((id_empleado) => ({ id_empleado, desde, horario_id })), { onConflict: "empresa_id,id_empleado,desde" });
  if (error) return { ok: false, mensaje: "No se pudo asignar. Intenta de nuevo." };
  revalidatePath("/admin", "layout");
  return { ok: true, mensaje: `${horario_id ? "Horario asignado" : "Horario retirado"} a ${empleados.length} ${empleados.length === 1 ? "persona" : "personas"}` };
}
