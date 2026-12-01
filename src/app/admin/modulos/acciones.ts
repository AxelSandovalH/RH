"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRH } from "@/lib/auth";

export type ResultadoAccion = { ok: boolean; mensaje: string } | null;

export async function solicitarModulo(_prev: ResultadoAccion, form: FormData): Promise<ResultadoAccion> {
  const perfil = await requireRH();
  if (perfil.rol !== "admin") return { ok: false, mensaje: "Sólo un administrador puede solicitar módulos" };
  const supabase = await createClient();
  const { error } = await supabase.from("solicitudes_modulo").insert({ modulo: String(form.get("modulo")) });
  if (error && error.code !== "23505") return { ok: false, mensaje: "No se pudo enviar la solicitud" };
  revalidatePath("/admin/modulos");
  return { ok: true, mensaje: "Solicitud registrada" };
}
