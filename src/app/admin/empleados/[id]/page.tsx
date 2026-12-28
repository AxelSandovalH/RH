import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Cifra, Etiqueta, FiltroPeriodo, Tarjeta, Titulo, Vacio, fmtHora } from "@/components/ui";
import { ESTADOS, fmtDia, fmtDuracion, hoy as fechaHoy, periodo, type DiaAsistencia } from "@/lib/asistencia";
import { requireRH } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FormAsignar } from "../../horarios/formularios";
import { FormCuenta } from "./form-cuenta";

// El menú lateral lee la ruta, que aquí sólo se conoce al pedirla: se resuelve en servidor.
export const instant = false;

export default async function EmpleadoPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ desde?: string; hasta?: string }>;
}) {
  const id = decodeURIComponent((await params).id);
  const { desde, hasta } = periodo(await searchParams);
  const hoy = fechaHoy();
  const perfil = await requireRH();
  const supabase = await createClient();
  const [empleadoRes, diasRes, horariosRes] = await Promise.all([
    supabase.from("empleados").select("id_empleado, nombre, puesto, servicio, estatus, cuenta_id").eq("id_empleado", id).maybeSingle(),
    supabase.rpc("asistencia_dias", { p_desde: desde, p_hasta: hasta, p_empleado: id }).order("dia", { ascending: false }),
    supabase.from("horarios").select("id, nombre").order("nombre"),
  ]);
  if (empleadoRes.error || diasRes.error || horariosRes.error) return <Vacio>No se pudo cargar el historial. Recarga la página.</Vacio>;
  const empleado = empleadoRes.data;
  if (!empleado) notFound();
  const { data: cuenta } = empleado.cuenta_id
    ? await supabase.from("perfiles").select("email").eq("id", empleado.cuenta_id).maybeSingle()
    : { data: null };

  const dias = diasRes.data as DiaAsistencia[];
  const contar = (estado: DiaAsistencia["estado"]) => dias.filter((d) => d.estado === estado).length;

  return (
    <>
      <Link href="/admin/empleados" className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white">
        <ArrowLeft size={16} aria-hidden /> Empleados
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Titulo descripcion={[empleado.id_empleado, empleado.puesto, dias[0]?.horario ?? "Sin horario"].filter(Boolean).join(" · ")}>
          {empleado.nombre}
        </Titulo>
        <FiltroPeriodo desde={desde} hasta={hasta} max={hoy} />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra valor={dias.filter((d) => d.entrada).length} texto="Días que checó" color="text-emerald-400" />
        <Cifra valor={contar("retardo")} texto="Retardos" color="text-amber-300" />
        <Cifra valor={contar("falta")} texto="Faltas" color="text-red-400" />
        <Cifra valor={fmtDuracion(dias.reduce((n, d) => n + (d.minutos ?? 0), 0))} texto="Tiempo registrado" />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Tarjeta titulo="Historial" className="overflow-x-auto lg:col-span-2">
          {dias.length ? (
            <table className="w-full text-sm">
              <thead className="text-left text-neutral-400">
                <tr>
                  <th className="py-1 pr-3 font-medium">Día</th>
                  <th className="py-1 pr-3 font-medium">Entrada</th>
                  <th className="py-1 pr-3 font-medium">Salida</th>
                  <th className="py-1 pr-3 font-medium">Tiempo</th>
                  <th className="py-1 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {dias.map((d) => (
                  <tr key={d.dia}>
                    <td className="py-2 pr-3 whitespace-nowrap">{fmtDia(d.dia)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{d.entrada ? fmtHora(d.entrada) : "—"}</td>
                    <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{d.salida ? fmtHora(d.salida) : "—"}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-neutral-400 tabular-nums">{fmtDuracion(d.minutos)}</td>
                    <td className="py-2 whitespace-nowrap">
                      <Etiqueta color={ESTADOS[d.estado].color}>{ESTADOS[d.estado].texto}{d.retardo > 0 && ` · ${d.retardo} min`}</Etiqueta>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Vacio>Sin registros en este periodo</Vacio>
          )}
        </Tarjeta>

        <div className="grid gap-4">
          <Tarjeta titulo="Horario">
            {horariosRes.data.length
              ? <FormAsignar horarios={horariosRes.data} hoy={hoy} idEmpleado={empleado.id_empleado} />
              : <p className="text-sm text-neutral-400">Aún no hay horarios. <Link href="/admin/horarios" className="underline">Crear uno</Link></p>}
          </Tarjeta>
          {perfil.rol === "admin" && (
            <Tarjeta titulo="Checar desde el celular">
              <FormCuenta idEmpleado={empleado.id_empleado} correo={cuenta?.email ?? null} />
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
