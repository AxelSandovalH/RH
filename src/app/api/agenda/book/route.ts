// Aparta la demo en QuickTurno. Si el negocio cobra anticipo, devuelve el enlace de pago de Stripe.
import { esFecha, QUICKTURNO, RESERVA, telefono } from "@/lib/agenda";

// Freno contra abuso por IP (QuickTurno crea la cita sin pedir verificación). Vive en memoria.
const LIMITE_POR_HORA = 6;
const consumo = new Map<string, { desde: number; total: number }>();

function excedeLimite(ip: string) {
  const ahora = Date.now();
  if (consumo.size > 5000) consumo.clear();
  const c = consumo.get(ip);
  if (!c || ahora - c.desde > 3_600_000) {
    consumo.set(ip, { desde: ahora, total: 1 });
    return false;
  }
  return ++c.total > LIMITE_POR_HORA;
}

export async function POST(request: Request) {
  const cuerpo = await request.json().catch(() => null);
  const { date, slot, name, phone, website } = cuerpo ?? {};
  // `website` es un campo invisible: sólo lo llenan los robots.
  if (website) return Response.json({ ok: true });

  const nombre = typeof name === "string" ? name.trim() : "";
  if (!esFecha(date) || typeof slot !== "string" || !/^\d{2}:\d{2}$/.test(slot) || !nombre || nombre.length > 80) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const numero = typeof phone === "string" ? telefono(phone) : null;
  if (!numero) return Response.json({ error: "phone" }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (excedeLimite(ip)) return Response.json({ error: "limit" }, { status: 429 });

  try {
    const res = await fetch(`${QUICKTURNO}/api/booking/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: RESERVA.slug,
        service_id: RESERVA.servicio,
        staff_id: RESERVA.consultor,
        date,
        slot,
        customer_name: nombre,
        customer_phone: numero,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const datos = await res.json().catch(() => null);
    if (res.status === 409) return Response.json({ error: "taken" }, { status: 409 });
    if (!res.ok || !datos?.ok) throw new Error(`QuickTurno ${res.status} ${datos?.error ?? ""}`);
    return Response.json({ ok: true, requiresPayment: !!datos.requiresPayment, checkoutUrl: datos.checkoutUrl });
  } catch (e) {
    console.error("[agenda] reserva:", e);
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
}
