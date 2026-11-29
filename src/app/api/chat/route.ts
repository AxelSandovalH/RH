// Puente entre el chat de la landing y el bot de QuickTurno. La URL vive sólo en el servidor.
// Contrato: se envía { bot, messages } y se espera { reply }.

type Mensaje = { role: "assistant" | "user"; content: string };

const MAX_MENSAJES = 16;
const MAX_LARGO = 2000;

function esMensaje(m: unknown): m is Mensaje {
  const x = m as Mensaje | null;
  return (
    !!x &&
    (x.role === "user" || x.role === "assistant") &&
    typeof x.content === "string" &&
    x.content.length > 0 &&
    x.content.length <= MAX_LARGO
  );
}

export async function POST(request: Request) {
  const url = process.env.QUICKTURNO_CHAT_URL;
  if (!url) return Response.json({ error: "Chat no configurado" }, { status: 503 });

  const cuerpo = await request.json().catch(() => null);
  const messages: unknown = cuerpo?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MENSAJES || !messages.every(esMensaje)) {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bot: process.env.QUICKTURNO_BOT_ID,
        messages: messages.map(({ role, content }) => ({ role, content })),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 429) return Response.json({ error: "Límite alcanzado" }, { status: 429 });
    const data = res.ok ? await res.json() : null;
    if (typeof data?.reply !== "string") throw new Error(`Respuesta inesperada (${res.status})`);
    return Response.json({ reply: data.reply });
  } catch (e) {
    console.error("[chat] QuickTurno no respondió:", e);
    return Response.json({ error: "El asistente no está disponible" }, { status: 502 });
  }
}
