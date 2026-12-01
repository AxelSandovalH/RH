import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Módulos contratados, o null si no se pudo consultar. Esto sólo decide qué se
 * muestra: quien bloquea los datos es la base (migración 0007).
 */
export async function misModulos(): Promise<string[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mis_modulos");
  return error ? null : (data as string[]);
}

/** Manda a la página de módulos si la empresa no tiene éste. */
export async function requireModulo(clave: string) {
  const mios = await misModulos();
  if (mios && !mios.includes(clave)) redirect("/admin/modulos");
}
