import Link from "next/link";
import { Download } from "lucide-react";
import { Cifra, FiltroPeriodo, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { fmtDia, fmtDuracion, hoy, periodo, type FilaReporte } from "@/lib/asistencia";
import { createClient } from "@/lib/supabase/server";

export default async function ReportesPage({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string }> }) {
  const { desde, hasta } = periodo(await searchParams);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reporte_asistencia", { p_desde: desde, p_hasta: hasta });
  const filas = (data ?? []) as FilaReporte[];
  const suma = (k: "programados" | "asistencias" | "retardos" | "faltas" | "minutos") => filas.reduce((n, f) => n + f[k], 0);
  const programados = suma("programados");

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Titulo descripcion={`Asistencia por persona, del ${fmtDia(desde)} al ${fmtDia(hasta)}`}>Reportes</Titulo>
        <div className="flex flex-wrap items-start gap-2">
          <FiltroPeriodo desde={desde} hasta={hasta} max={hoy()} />
          <a href={`/admin/reportes/csv?desde=${desde}&hasta=${hasta}`} download
            className="mb-6 flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-emerald-300">
            <Download size={16} aria-hidden /> Excel (CSV)
          </a>
        </div>
      </div>

      {error ? (
        <Tarjeta><Vacio>No se pudo cargar el reporte. Recarga la página.</Vacio></Tarjeta>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra valor={programados ? `${Math.round(((programados - suma("faltas")) / programados) * 100)}%` : "—"} texto="Asistencia" color="text-emerald-400" />
            <Cifra valor={suma("retardos")} texto="Retardos" color="text-amber-300" />
            <Cifra valor={suma("faltas")} texto="Faltas" color="text-red-400" />
            <Cifra valor={`${Math.round(suma("minutos") / 60).toLocaleString("es-MX")} h`} texto="Horas registradas" />
          </div>
          <Tarjeta titulo="Por persona" className="overflow-x-auto">
            {filas.length ? (
              <table className="w-full text-sm">
                <thead className="text-left text-neutral-400">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Persona</th>
                    <th className="py-1 pr-3 font-medium">Horario</th>
                    <th className="py-1 pr-3 text-right font-medium">Días que checó</th>
                    <th className="py-1 pr-3 text-right font-medium">Retardos</th>
                    <th className="py-1 pr-3 text-right font-medium">Min. tarde</th>
                    <th className="py-1 pr-3 text-right font-medium">Faltas</th>
                    <th className="py-1 text-right font-medium">Horas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 tabular-nums">
                  {filas.map((f) => (
                    <tr key={f.id_empleado}>
                      <td className="py-2 pr-3">
                        <Link href={`/admin/empleados/${encodeURIComponent(f.id_empleado)}?desde=${desde}&hasta=${hasta}`} className="font-medium hover:underline">{f.nombre}</Link>
                        {f.puesto && <span className="text-neutral-500"> · {f.puesto}</span>}
                      </td>
                      <td className="py-2 pr-3 text-neutral-400">{f.horario ?? "Sin horario"}</td>
                      <td className="py-2 pr-3 text-right">{f.asistencias}</td>
                      <td className={`py-2 pr-3 text-right ${f.retardos ? "text-amber-300" : "text-neutral-500"}`}>{f.retardos}</td>
                      <td className="py-2 pr-3 text-right text-neutral-400">{f.minutos_retardo}</td>
                      <td className={`py-2 pr-3 text-right ${f.faltas ? "text-red-400" : "text-neutral-500"}`}>{f.faltas}</td>
                      <td className="py-2 text-right whitespace-nowrap">{fmtDuracion(f.minutos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Vacio>Sin empleados en este periodo</Vacio>
            )}
          </Tarjeta>
          <p className="mt-3 text-xs text-neutral-500">
            Las faltas y los retardos se cuentan sólo en días con horario asignado. Los días festivos y permisos aún no se descuentan.
          </p>
        </>
      )}
    </>
  );
}
