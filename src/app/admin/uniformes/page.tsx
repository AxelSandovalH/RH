import Link from "next/link";
import { requireModulo } from "@/lib/modulos";
import { createClient } from "@/lib/supabase/server";
import { Etiqueta, Tarjeta, Titulo, Vacio, fmtFecha } from "@/components/ui";
import { AccionesSolicitud, FormMovimiento, FormPrenda } from "./formularios";

const ESTATUS: Record<string, { texto: string; color: string }> = {
  pendiente: { texto: "Pendiente", color: "ambar" },
  requiere_aprobacion: { texto: "Requiere excepción", color: "rojo" },
  aprobada: { texto: "Por revisar existencia", color: "ambar" },
  surtida: { texto: "Lista para entregar", color: "azul" },
  en_espera: { texto: "En espera de stock", color: "ambar" },
  entregada: { texto: "Entregada", color: "verde" },
  rechazada: { texto: "Rechazada", color: "gris" },
  cancelada: { texto: "Cancelada", color: "gris" },
};

type Solicitud = {
  id: string;
  estatus: string;
  justificacion: string | null;
  alertas: string[];
  motivo_excepcion: string | null;
  motivo_rechazo: string | null;
  fecha_solicitud: string;
  empleados: { nombre: string; estatus: string } | null;
  perfiles: { nombre: string } | null;
  solicitud_items: { sku: string; cantidad: number }[];
};

export default async function UniformesPage({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { ver = "abiertas" } = await searchParams;
  await requireModulo("uniformes");
  const supabase = await createClient();

  let consulta = supabase
    .from("solicitudes")
    .select("id, estatus, justificacion, alertas, motivo_excepcion, motivo_rechazo, fecha_solicitud, empleados(nombre, estatus), perfiles!solicitudes_supervisor_id_fkey(nombre), solicitud_items(sku, cantidad)")
    .order("fecha_solicitud", { ascending: false })
    .limit(100);
  if (ver === "abiertas") consulta = consulta.in("estatus", ["pendiente", "requiere_aprobacion", "aprobada", "en_espera", "surtida"]);

  const [solicitudesRes, inventarioRes] = await Promise.all([
    consulta,
    supabase.from("inventario").select("sku, prenda, talla, cantidad_disponible, cantidad_apartada, stock_minimo").order("prenda").order("talla"),
  ]);
  const solicitudes = (solicitudesRes.data ?? []) as unknown as Solicitud[];
  const inventario = inventarioRes.data ?? [];

  if (solicitudesRes.error || inventarioRes.error) {
    return (
      <>
        <Titulo>Uniformes y EPP</Titulo>
        <Vacio>No se pudieron cargar los datos. Recarga la página; si sigue igual, avisa a soporte.</Vacio>
      </>
    );
  }

  // Lo que falta para surtir a quienes esperan (sirve de lista de compras)
  const faltantes = new Map<string, number>();
  for (const s of solicitudes) {
    if (s.estatus === "en_espera") s.solicitud_items.forEach((i) => faltantes.set(i.sku, (faltantes.get(i.sku) ?? 0) + i.cantidad));
  }
  for (const i of inventario) {
    const falta = (faltantes.get(i.sku) ?? 0) - (i.cantidad_disponible - i.cantidad_apartada);
    if (falta > 0) faltantes.set(i.sku, falta);
    else faltantes.delete(i.sku);
  }

  return (
    <>
      <Link href="/campo" className="float-right rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-emerald-300">Nueva solicitud</Link>
      <Titulo descripcion="Solicitudes de los supervisores e inventario por prenda y talla">Uniformes y EPP</Titulo>

      <Tarjeta className="mb-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-200">Solicitudes</h2>
          <div className="flex gap-1 text-xs">
            {[["abiertas", "Por atender"], ["todas", "Todas"]].map(([v, t]) => (
              <a key={v} href={`?ver=${v}`} className={`rounded-full px-3 py-1 ${ver === v ? "bg-white/[0.06] text-neutral-950" : "bg-white/[0.06]"}`}>{t}</a>
            ))}
          </div>
        </div>
        {solicitudes.length ? (
          <ul className="divide-y divide-white/10">
            {solicitudes.map((s) => {
              const e = ESTATUS[s.estatus] ?? { texto: s.estatus, color: "gris" };
              return (
                <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {s.empleados?.nombre ?? "—"} <Etiqueta color={e.color}>{e.texto}</Etiqueta>
                    </p>
                    <p className="text-neutral-400">{s.solicitud_items.map((i) => `${i.cantidad}× ${i.sku}`).join(", ")}</p>
                    <p className="text-xs text-neutral-500">
                      {fmtFecha(s.fecha_solicitud)} · pidió {s.perfiles?.nombre ?? "—"}
                    </p>
                    {s.empleados?.estatus === "baja" && s.estatus === "surtida" && (
                      <p className="mt-1 text-xs font-medium text-red-400">Causó baja: entrega sólo si ya recibió las prendas; si no, cancela.</p>
                    )}
                    {s.alertas.map((a) => (
                      <p key={a} className="mt-1 text-xs text-amber-300">⚠ {a.replace("LIMITE_ANUAL: ", "").replace("ARTICULO_6_MESES: ", "Mismo artículo en 6 meses: ")}</p>
                    ))}
                    {s.motivo_excepcion && <p className="mt-1 text-xs text-neutral-400">Excepción: {s.motivo_excepcion}</p>}
                    {s.motivo_rechazo && <p className="mt-1 text-xs text-neutral-400">Motivo: {s.motivo_rechazo}</p>}
                    {s.justificacion && <p className="mt-1 text-xs text-red-400">Justificación: {s.justificacion}</p>}
                  </div>
                  <AccionesSolicitud id={s.id} estatus={s.estatus} conAlertas={s.alertas.length > 0} />
                </li>
              );
            })}
          </ul>
        ) : (
          <Vacio>No hay solicitudes {ver === "abiertas" ? "por atender" : ""}</Vacio>
        )}
      </Tarjeta>

      {faltantes.size > 0 && (
        <Tarjeta titulo="Faltante por comprar para surtir la espera" className="mb-4">
          <p className="text-sm text-neutral-400">{[...faltantes].map(([sku, n]) => `${n}× ${sku}`).join(", ")}</p>
        </Tarjeta>
      )}

      <Tarjeta>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-neutral-200">Inventario</h2>
          <FormPrenda />
        </div>
        {inventario.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-neutral-400">
                <tr>
                  <th className="py-1 font-medium">SKU</th>
                  <th className="py-1 font-medium">Prenda</th>
                  <th className="py-1 font-medium">Talla</th>
                  <th className="py-1 text-right font-medium">En almacén</th>
                  <th className="py-1 text-right font-medium">Apartado</th>
                  <th className="py-1 text-right font-medium">Libre</th>
                  <th className="py-1 text-right font-medium">Mínimo</th>
                  <th className="py-1 text-right font-medium">Entrada / ajuste</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {inventario.map((i) => (
                  <tr key={i.sku}>
                    <td className="py-2 text-neutral-400">{i.sku}</td>
                    <td className="py-2 capitalize">{i.prenda}</td>
                    <td className="py-2">{i.talla}</td>
                    <td className="py-2 text-right tabular-nums">{i.cantidad_disponible}</td>
                    <td className="py-2 text-right tabular-nums text-neutral-400">{i.cantidad_apartada}</td>
                    <td className="py-2 text-right tabular-nums">
                      {i.cantidad_disponible - i.cantidad_apartada <= i.stock_minimo
                        ? <Etiqueta color="rojo">{i.cantidad_disponible - i.cantidad_apartada}</Etiqueta>
                        : i.cantidad_disponible - i.cantidad_apartada}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-400">{i.stock_minimo}</td>
                    <td className="py-2"><FormMovimiento sku={i.sku} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Vacio>Sin prendas. Agrega la primera arriba (por ejemplo: camisa, talla M).</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
