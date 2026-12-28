import Link from "next/link";
import { Etiqueta, FiltroPeriodo, Tarjeta, Titulo, Vacio, fmtHora } from "@/components/ui";
import { fmtDia, fmtDias, fmtProgramada, hoy as fechaHoy, periodo, type DiaAsistencia, type Horario } from "@/lib/asistencia";
import { createClient } from "@/lib/supabase/server";
import { FormAsignar, FormHorario } from "./formularios";

const TOPE = 200;

export default async function HorariosPage({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string }> }) {
  const { desde, hasta } = periodo(await searchParams, 7);
  const hoy = fechaHoy();
  const supabase = await createClient();
  const [horariosRes, hoyRes, retardosRes] = await Promise.all([
    supabase.from("horarios").select("id, nombre, hora_entrada, hora_salida, dias, tolerancia_min").order("hora_entrada").order("nombre"),
    supabase.rpc("asistencia_dias", { p_desde: hoy, p_hasta: hoy }),
    supabase.rpc("asistencia_dias", { p_desde: desde, p_hasta: hasta }).eq("estado", "retardo")
      .order("dia", { ascending: false }).order("retardo", { ascending: false }).limit(TOPE),
  ]);
  if (horariosRes.error || hoyRes.error || retardosRes.error) return <Vacio>No se pudieron cargar los horarios. Recarga la página.</Vacio>;
  const horarios = horariosRes.data as Horario[];
  const personas = hoyRes.data as DiaAsistencia[];
  const retardos = retardosRes.data as DiaAsistencia[];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Titulo descripcion="Turnos, tolerancia y llegadas tarde">Horarios y retardos</Titulo>
        <FiltroPeriodo desde={desde} hasta={hasta} max={hoy} />
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {horarios.map((h) => (
          <Tarjeta key={h.id}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{h.nombre}</h2>
              <Etiqueta>{personas.filter((p) => p.horario === h.nombre).length} personas</Etiqueta>
            </div>
            <p className="mt-3 text-xl font-semibold tracking-tight tabular-nums">{fmtProgramada(h.hora_entrada)} – {fmtProgramada(h.hora_salida)}</p>
            <p className="mt-1 text-sm text-neutral-400">{fmtDias(h.dias)} · {h.tolerancia_min} min de tolerancia</p>
          </Tarjeta>
        ))}
      </div>

      <Tarjeta titulo={`Retardos (${retardos.length === TOPE ? `${TOPE}+` : retardos.length})`} className="overflow-x-auto">
        {retardos.length ? (
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-400">
              <tr>
                <th className="py-1 pr-3 font-medium">Día</th>
                <th className="py-1 pr-3 font-medium">Persona</th>
                <th className="py-1 pr-3 font-medium">Horario</th>
                <th className="py-1 pr-3 font-medium">Debía entrar</th>
                <th className="py-1 pr-3 font-medium">Entró</th>
                <th className="py-1 font-medium">Retardo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {retardos.map((r) => (
                <tr key={r.dia + r.id_empleado}>
                  <td className="py-2 pr-3 whitespace-nowrap text-neutral-400">{fmtDia(r.dia)}</td>
                  <td className="py-2 pr-3 font-medium"><Link href={`/admin/empleados/${encodeURIComponent(r.id_empleado)}`} className="hover:underline">{r.nombre}</Link></td>
                  <td className="py-2 pr-3 text-neutral-400">{r.horario}</td>
                  <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{fmtProgramada(r.hora_entrada!)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{fmtHora(r.entrada!)}</td>
                  <td className="py-2 whitespace-nowrap"><Etiqueta color="ambar">{r.retardo} min</Etiqueta></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Vacio>{horarios.length ? "Sin retardos en este periodo" : "Crea un horario y asígnalo para empezar a medir retardos"}</Vacio>
        )}
      </Tarjeta>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Nuevo horario"><FormHorario /></Tarjeta>
        <Tarjeta titulo="Asignar horario">
          {horarios.length ? <FormAsignar horarios={horarios} hoy={hoy} empleados={personas} /> : <Vacio>Primero crea un horario</Vacio>}
        </Tarjeta>
      </div>
    </>
  );
}
