import { createClient } from "@/lib/supabase/server";
import { requireRH } from "@/lib/auth";
import { misModulos } from "@/lib/modulos";
import { Etiqueta, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { BotonSolicitar } from "./boton-solicitar";

export default async function ModulosPage() {
  const perfil = await requireRH();
  const supabase = await createClient();
  const [mios, catalogo, pedidos] = await Promise.all([
    misModulos(),
    supabase.from("modulos").select("clave, nombre, descripcion, incluido").order("orden"),
    supabase.from("solicitudes_modulo").select("modulo").eq("estado", "pendiente"),
  ]);
  const pendientes = new Set((pedidos.data ?? []).map((p) => p.modulo));

  return (
    <>
      <Titulo descripcion="Lo que tu empresa tiene activo y lo que puede agregar">Módulos</Titulo>
      {mios && catalogo.data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {catalogo.data.map((m) => (
            <Tarjeta key={m.clave}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="font-semibold">{m.nombre}</h2>
                {m.incluido ? <Etiqueta>Incluido</Etiqueta>
                  : mios.includes(m.clave) ? <Etiqueta color="verde">Activo</Etiqueta>
                  : pendientes.has(m.clave) ? <Etiqueta color="ambar">Solicitado</Etiqueta> : null}
              </div>
              <p className="mb-4 text-sm text-neutral-600">{m.descripcion}</p>
              {!mios.includes(m.clave) && !pendientes.has(m.clave) &&
                (perfil.rol === "admin" ? <BotonSolicitar modulo={m.clave} />
                  : <p className="text-xs text-neutral-500">Un administrador de tu empresa puede solicitarlo.</p>)}
            </Tarjeta>
          ))}
        </div>
      ) : (
        <Vacio>No se pudieron cargar los módulos.</Vacio>
      )}
    </>
  );
}
