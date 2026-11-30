// Horarios libres de un día, consultados a QuickTurno (su API no permite llamarla desde el navegador).
import { esFecha, QUICKTURNO, RESERVA } from "@/lib/agenda";

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
  if (!esFecha(date)) return Response.json({ error: "Fecha inválida" }, { status: 400 });

  const consulta = new URLSearchParams({ slug: RESERVA.slug, service: RESERVA.servicio, staff: RESERVA.consultor, date });
  try {
    const res = await fetch(`${QUICKTURNO}/api/booking/slots?${consulta}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const datos = res.ok ? await res.json() : null;
    if (!Array.isArray(datos?.slots)) throw new Error(`QuickTurno ${res.status}`);
    return Response.json({ slots: datos.slots });
  } catch (e) {
    console.error("[agenda] horarios:", e);
    return Response.json({ error: "No disponible" }, { status: 502 });
  }
}
