"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requirePerfil } from "@/lib/auth";

export type Renglon = { sku: string; cantidad: number };
export type ResultadoEnvio = { ok: boolean; mensaje: string };

export async function enviarSolicitud(empleado: string, items: Renglon[], justificacion: string): Promise<ResultadoEnvio> {
  await requirePerfil();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("crear_solicitud", {
    p_empleado: empleado,
    p_items: items,
    p_justificacion: justificacion.trim() || null,
  });
  if (error) {
    console.error("[campo] crear_solicitud:", error);
    // P0001 = mensajes escritos por nuestras funciones; los demás son técnicos.
    const mensaje = error.code === "P0001" ? error.message.replace(/^[A-Z_0-9]+: /, "") : "No se pudo enviar. Intenta de nuevo.";
    return { ok: false, mensaje };
  }
  const { data: creada } = await supabase.from("solicitudes").select("estatus").eq("id", data).single();
  revalidatePath("/campo");
  return {
    ok: true,
    mensaje: creada?.estatus === "requiere_aprobacion" ? "Enviada. RH debe autorizar la excepción." : "Enviada a RH.",
  };
}
