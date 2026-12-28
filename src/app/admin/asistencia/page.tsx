import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Cifra, Etiqueta, Tarjeta, Titulo, Vacio, fmtFecha, fmtHora } from "@/components/ui";
import { ESTADOS, esFecha, fmtProgramada, hoy as fechaHoy, type DiaAsistencia } from "@/lib/asistencia";

const MOTIVOS: Record<string, string> = {
  NO_RECONOCIDO: "Rostro no reconocido",
  FUERA_DE_ZONA: "Fuera de la zona",
  GPS_IMPRECISO: "GPS impreciso",
  DISPOSITIVO_INACTIVO: "Equipo no habilitado",
  HUELLA_NO_RECONOCIDA: "Huella no reconocida",
  HUELLA_SIN_EMPLEADO: "Huella sin empleado asignado",
};

type Checada = {
  id: string;
  tipo: "entrada" | "salida";
  fecha: string;
  foto_path: string | null;
  similitud: number | null;
  distancia_m: number | null;
  empleados: { id_empleado: string; nombre: string } | null;
  ubicaciones: { nombre: string } | null;
};

export default async function AsistenciaPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const { dia: diaParam } = await searchParams;
  const supabase = await createClient();

  const hoy = fechaHoy();
  const dia = esFecha(diaParam) && diaParam <= hoy ? diaParam : hoy;
  // Rango del día en hora del centro de México (UTC-6, sin horario de verano)
  const desde = new Date(`${dia}T00:00:00-06:00`).toISOString();
  const hasta = new Date(new Date(desde).getTime() + 86_400_000).toISOString();

  const [diaRes, checadasRes, rechazosRes, ubicacionesRes, dispositivosRes] = await Promise.all([
    supabase.rpc("asistencia_dias", { p_desde: dia, p_hasta: dia }),
    supabase
      .from("checadas")
      .select("id, tipo, fecha, foto_path, similitud, distancia_m, empleados(id_empleado, nombre), ubicaciones(nombre)")
      .gte("fecha", desde)
      .lt("fecha", hasta)
      .order("fecha", { ascending: true }),
    supabase
      .from("checadas_rechazos")
      .select("id, fecha, motivo, detalle, foto_path")
      .gte("fecha", new Date(new Date(desde).getTime() - 2 * 86_400_000).toISOString())
      .lt("fecha", hasta)
      .order("fecha", { ascending: false })
      .limit(30),
    supabase.from("ubicaciones").select("id, nombre, lat, lng, radio_metros, activo").order("nombre"),
    supabase.from("dispositivos").select("id, nombre, activo, ubicaciones(nombre)").order("nombre"),
  ]);

  const checadas = (checadasRes.data ?? []) as unknown as Checada[];
  const rechazos = rechazosRes.data ?? [];

  // URLs firmadas (1 hora) para ver las fotos del bucket privado
  const rutas = [...checadas.map((c) => c.foto_path), ...rechazos.map((r) => r.foto_path)].filter(Boolean) as string[];
  const urls = new Map<string, string>();
  if (rutas.length) {
    const { data } = await supabase.storage.from("asistencia").createSignedUrls(rutas, 3600);
    data?.forEach((d) => d.path && d.signedUrl && urls.set(d.path, d.signedUrl));
  }

  const personas = (diaRes.data ?? []) as DiaAsistencia[];
  const llegaron = personas.filter((p) => p.entrada);
  const faltantes = personas.filter((p) => !p.entrada && p.estado !== "descanso");
  const cuenta = (estado: DiaAsistencia["estado"]) => personas.filter((p) => p.estado === estado).length;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Titulo descripcion="Quién llegó, quién falta y sus checadas">Asistencia</Titulo>
        <form className="mb-6 flex gap-2">
          <input type="date" name="dia" defaultValue={dia} max={hoy} className="rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm" />
          <button className="rounded-lg border border-white/15 bg-white/[0.03] px-4 py-2 text-sm">Ver</button>
        </form>
      </div>

      {diaRes.error ? (
        <Tarjeta><Vacio>No se pudo cargar la asistencia del día. Recarga la página.</Vacio></Tarjeta>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Cifra valor={llegaron.length} texto="Llegaron" color="text-emerald-400" />
            <Cifra valor={cuenta("retardo")} texto="Con retardo" color="text-amber-300" />
            <Cifra valor={faltantes.length} texto="Faltantes" color="text-red-400" />
            <Cifra valor={cuenta("descanso")} texto="En descanso" />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-3">
            <Tarjeta titulo={`Llegaron (${llegaron.length})`} className="overflow-x-auto lg:col-span-2">
              {llegaron.length ? (
                <table className="w-full text-sm">
                  <thead className="text-left text-neutral-400">
                    <tr>
                      <th className="py-1 pr-3 font-medium">Persona</th>
                      <th className="py-1 pr-3 font-medium">Entrada</th>
                      <th className="py-1 pr-3 font-medium">Salida</th>
                      <th className="py-1 pr-3 font-medium">Ubicación</th>
                      <th className="py-1 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {llegaron.map((p) => (
                      <tr key={p.id_empleado}>
                        <td className="py-2 pr-3 font-medium"><Persona p={p} /></td>
                        <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{fmtHora(p.entrada!)}</td>
                        <td className="py-2 pr-3 whitespace-nowrap tabular-nums">
                          {p.salida ? fmtHora(p.salida) : dia === hoy ? <Etiqueta color="verde">En turno</Etiqueta> : <span className="text-neutral-500">Sin salida</span>}
                        </td>
                        <td className="py-2 pr-3 text-neutral-400">{p.ubicacion ?? "—"}</td>
                        <td className="py-2 whitespace-nowrap">
                          <Etiqueta color={ESTADOS[p.estado].color}>{ESTADOS[p.estado].texto}{p.retardo > 0 && ` · ${p.retardo} min`}</Etiqueta>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Vacio>Nadie ha checado este día</Vacio>
              )}
            </Tarjeta>

            <Tarjeta titulo={`Faltantes (${faltantes.length})`}>
              {faltantes.length ? (
                <ul className="divide-y divide-white/10 text-sm">
                  {faltantes.map((p) => (
                    <li key={p.id_empleado} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium"><Persona p={p} /></p>
                        <p className="truncate text-xs text-neutral-400">
                          {p.hora_entrada ? `Entra ${fmtProgramada(p.hora_entrada)}` : "Sin horario asignado"}
                        </p>
                      </div>
                      <Etiqueta color={ESTADOS[p.estado].color}>{ESTADOS[p.estado].texto}</Etiqueta>
                    </li>
                  ))}
                </ul>
              ) : (
                <Vacio>No falta nadie</Vacio>
              )}
            </Tarjeta>
          </div>
        </>
      )}

      <Tarjeta titulo={`Registro de checadas (${checadas.length})`} className="mt-4">
        {checadas.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {checadas.map((c) => (
              <li key={c.id} className="overflow-hidden rounded-lg border border-white/10">
                {c.foto_path && urls.get(c.foto_path) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls.get(c.foto_path)} alt={`Foto de ${c.empleados?.nombre ?? "checada"}`} className="aspect-[4/3] w-full -scale-x-100 object-cover" />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-white/[0.06] text-xs text-neutral-500">Sin foto</div>
                )}
                <div className="p-2 text-xs">
                  <p className="truncate font-medium">{c.empleados?.nombre ?? "—"}</p>
                  <p className="flex items-center justify-between text-neutral-400">
                    <span>{fmtHora(c.fecha)}</span>
                    <Etiqueta color={c.tipo === "entrada" ? "verde" : "azul"}>{c.tipo === "entrada" ? "Entrada" : "Salida"}</Etiqueta>
                  </p>
                  {c.similitud != null && (
                    <p className="text-neutral-500" title="Distancia facial: menor es más parecido (límite 0.5)">
                      Coincidencia {Math.round((1 - c.similitud) * 100)}% · {c.distancia_m ?? "?"} m
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio>Sin checadas este día</Vacio>
        )}
      </Tarjeta>

      <Tarjeta titulo="Intentos rechazados · 3 días hasta la fecha elegida" className="mt-4">
        {rechazos.length ? (
          <ul className="divide-y divide-white/10 text-sm">
            {rechazos.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2">
                {r.foto_path && urls.get(r.foto_path) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls.get(r.foto_path)} alt="Foto del intento" className="h-10 w-10 -scale-x-100 rounded object-cover" />
                ) : (
                  <div className="h-10 w-10 rounded bg-white/[0.06]" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{MOTIVOS[r.motivo] ?? r.motivo}</p>
                  {r.detalle && <p className="truncate text-xs text-neutral-400">{r.detalle}</p>}
                </div>
                <span className="text-xs tabular-nums text-neutral-400">
                  {fmtFecha(r.fecha)} {fmtHora(r.fecha)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio>Sin rechazos</Vacio>
        )}
      </Tarjeta>

      <Tarjeta titulo="Checadores" className="mt-4">
        {ubicacionesRes.data?.length ? (
          <ul className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {ubicacionesRes.data.map((u) => {
              const celulares = (dispositivosRes.data ?? []).filter(
                (d) => (d.ubicaciones as unknown as { nombre: string } | null)?.nombre === u.nombre,
              );
              return (
                <li key={u.id}>
                  <p className="font-medium">
                    {u.nombre} {!u.activo && <Etiqueta color="rojo">Inactiva</Etiqueta>}
                  </p>
                  <p className="text-xs text-neutral-400">
                    Radio {u.radio_metros} m ·{" "}
                    <a className="underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${u.lat},${u.lng}`}>
                      ver mapa
                    </a>
                  </p>
                  <p className="text-xs text-neutral-400">
                    {celulares.length ? celulares.map((d) => d.nombre).join(", ") : "Sin celular checador"}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <Vacio>Sin ubicaciones registradas</Vacio>
        )}
      </Tarjeta>
    </>
  );
}

function Persona({ p }: { p: DiaAsistencia }) {
  return <Link href={`/admin/empleados/${encodeURIComponent(p.id_empleado)}`} className="hover:underline">{p.nombre}</Link>;
}
