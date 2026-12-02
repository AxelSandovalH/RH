import { createClient } from "@/lib/supabase/server";
import { requirePerfil } from "@/lib/auth";
import { misModulos } from "@/lib/modulos";
import { Etiqueta, Tarjeta, Vacio, fmtFecha } from "@/components/ui";
import { FormSolicitud } from "./form-solicitud";

const ESTATUS: Record<string, { texto: string; color: string }> = {
  pendiente: { texto: "Enviada a RH", color: "ambar" },
  requiere_aprobacion: { texto: "RH revisa excepción", color: "ambar" },
  aprobada: { texto: "Autorizada", color: "azul" },
  en_espera: { texto: "En espera de stock", color: "ambar" },
  surtida: { texto: "Lista para entregar", color: "azul" },
  entregada: { texto: "Entregada", color: "verde" },
  rechazada: { texto: "Rechazada", color: "rojo" },
  cancelada: { texto: "Cancelada", color: "gris" },
};

type Solicitud = {
  id: string;
  estatus: string;
  id_empleado: string;
  motivo_rechazo: string | null;
  fecha_solicitud: string;
  empleados: { nombre: string } | null;
  solicitud_items: { sku: string; cantidad: number }[];
};

export default async function CampoPage() {
  const perfil = await requirePerfil();
  const mios = await misModulos();
  if (mios && !mios.includes("uniformes")) return <Vacio>Tu empresa no tiene activo el módulo de Uniformes.</Vacio>;

  const supabase = await createClient();
  const [inventario, propias] = await Promise.all([
    supabase.from("inventario").select("sku, prenda, talla, cantidad_disponible, cantidad_apartada").order("prenda").order("talla"),
    supabase
      .from("solicitudes")
      .select("id, estatus, id_empleado, motivo_rechazo, fecha_solicitud, empleados(nombre), solicitud_items(sku, cantidad)")
      .eq("supervisor_id", perfil.id)
      .order("fecha_solicitud", { ascending: false })
      .limit(30),
  ]);
  if (inventario.error || propias.error) return <Vacio>No se pudieron cargar los datos. Recarga la página.</Vacio>;
  const solicitudes = propias.data as unknown as Solicitud[];

  return (
    <>
      <FormSolicitud
        inventario={inventario.data.map((i) => ({
          sku: i.sku, prenda: i.prenda, talla: i.talla, libre: i.cantidad_disponible - i.cantidad_apartada,
        }))}
      />
      <Tarjeta titulo="Mis solicitudes" className="mt-6">
        {solicitudes.length ? (
          <ul className="divide-y divide-neutral-100">
            {solicitudes.map((s) => {
              const e = ESTATUS[s.estatus] ?? { texto: s.estatus, color: "gris" };
              return (
                <li key={s.id} className="py-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{s.empleados?.nombre ?? `${s.id_empleado} (baja)`}</p>
                    <Etiqueta color={e.color}>{e.texto}</Etiqueta>
                  </div>
                  <p className="text-neutral-600">{s.solicitud_items.map((i) => `${i.cantidad}× ${i.sku}`).join(", ")}</p>
                  <p className="text-xs text-neutral-400">{fmtFecha(s.fecha_solicitud)}</p>
                  {s.motivo_rechazo && <p className="mt-1 text-xs text-neutral-600">Motivo: {s.motivo_rechazo}</p>}
                </li>
              );
            })}
          </ul>
        ) : (
          <Vacio>Aún no has enviado solicitudes</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
