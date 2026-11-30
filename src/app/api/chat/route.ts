// Asistente del chat de la landing: Claude, con la clave sólo en el servidor (ANTHROPIC_API_KEY).
import Anthropic from "@anthropic-ai/sdk";
import { INSTRUCCIONES } from "./instrucciones";

const MAX_PREGUNTAS = 8;
const MAX_LARGO_USUARIO = 400;
const MAX_LARGO_ASISTENTE = 4000;
// Freno contra abuso por IP. Vive en memoria: es por instancia del servidor y se reinicia con ella.
const LIMITE_POR_HORA = 30;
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

function esMensaje(m: unknown): m is Anthropic.MessageParam & { content: string } {
  const x = m as { role?: unknown; content?: unknown } | null;
  if (!x || typeof x.content !== "string" || !x.content.trim()) return false;
  if (x.role === "user") return x.content.length <= MAX_LARGO_USUARIO;
  return x.role === "assistant" && x.content.length <= MAX_LARGO_ASISTENTE;
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "Chat no configurado" }, { status: 503 });

  const cuerpo = await request.json().catch(() => null);
  const messages: unknown = cuerpo?.messages;
  if (
    !Array.isArray(messages) ||
    !messages.length ||
    messages.length > MAX_PREGUNTAS * 2 ||
    !messages.every(esMensaje) ||
    messages[0].role !== "user" ||
    messages[messages.length - 1].role !== "user"
  ) {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (excedeLimite(ip)) return Response.json({ error: "Límite alcanzado" }, { status: 429 });

  try {
    const cliente = new Anthropic({ timeout: 30_000, maxRetries: 1 });
    const respuesta = await cliente.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      system: INSTRUCCIONES,
      messages: messages.map(({ role, content }) => ({ role, content })),
      // Si el modelo declina por seguridad, la API reintenta con otro modelo.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    const reply = respuesta.content
      .flatMap((b) => (b.type === "text" ? [b.text] : []))
      .join("")
      .trim();
    if (respuesta.stop_reason === "refusal" || !reply) {
      return Response.json({ reply: "Con eso no puedo ayudarte aquí. Escríbenos por WhatsApp y lo vemos." });
    }
    return Response.json({ reply });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "Límite alcanzado" }, { status: 429 });
    console.error("[chat]", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return Response.json({ error: "El asistente no está disponible" }, { status: 502 });
  }
}
