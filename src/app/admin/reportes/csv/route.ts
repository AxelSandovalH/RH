// Detalle del periodo (una fila por persona y día) para abrir en Excel.
import { fmtHora } from "@/components/ui";
import { ESTADOS, periodo, type DiaAsistencia } from "@/lib/asistencia";
import { requireRH } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const PAGINA = 1000; // tope de filas por consulta de Supabase

// Una celda que empieza con = + - @ se ejecutaría como fórmula en Excel.
function celda(v: string | number | null) {
  const t = String(v ?? "");
  return `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  await requireRH();
  const url = new URL(request.url);
  const { desde, hasta } = periodo({ desde: url.searchParams.get("desde") ?? undefined, hasta: url.searchParams.get("hasta") ?? undefined });
  const supabase = await createClient();

  const filas: DiaAsistencia[] = [];
  for (;;) {
    const { data, error } = await supabase
      .rpc("asistencia_dias", { p_desde: desde, p_hasta: hasta })
      .order("dia").order("nombre").order("id_empleado")
      .range(filas.length, filas.length + PAGINA - 1);
    if (error) {
      console.error("[reportes] csv:", error);
      return new Response("No se pudo generar el reporte", { status: 500 });
    }
    filas.push(...(data as DiaAsistencia[]));
    if (data.length < PAGINA) break;
  }

  const lineas = [
    ["Fecha", "No.", "Nombre", "Puesto", "Horario", "Estado", "Entrada", "Salida", "Minutos de retardo", "Horas registradas", "Ubicación"],
    ...filas.map((f) => [
      f.dia, f.id_empleado, f.nombre, f.puesto, f.horario, ESTADOS[f.estado].texto,
      f.entrada && fmtHora(f.entrada), f.salida && fmtHora(f.salida), f.retardo, f.minutos == null ? null : (f.minutos / 60).toFixed(2), f.ubicacion,
    ]),
  ];
  // El BOM hace que Excel respete los acentos.
  return new Response("\uFEFF" + lineas.map((l) => l.map(celda).join(",")).join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="asistencia-${desde}-a-${hasta}.csv"`,
      "cache-control": "no-store",
    },
  });
}
