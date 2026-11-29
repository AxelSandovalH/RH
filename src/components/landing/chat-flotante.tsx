"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

type Mensaje = { role: "assistant" | "user"; content: string };

const SALUDO = "Hola, soy el asistente de Xayac. ¿Qué necesita tu negocio?";
const SUGERENCIAS = ["Quiero una demo", "¿Cómo funciona el checador?", "¿Cuánto cuesta?"];
const MAX_PREGUNTAS = 8;

/**
 * Chat flotante. Con el bot de QuickTurno configurado conversa dentro de la página
 * (vía /api/chat); sin configurar, o si falla, ofrece seguir por WhatsApp.
 */
export function ChatFlotante({ botActivo, whatsapp }: { botActivo: boolean; whatsapp: string }) {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ role: "assistant", content: SALUDO }]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const lista = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const preguntas = mensajes.filter((m) => m.role === "user").length;
  const agotado = preguntas >= MAX_PREGUNTAS;

  useEffect(() => {
    if (!abierto) return;
    entrada.current?.focus();
    const cerrarConEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("keydown", cerrarConEsc);
    return () => document.removeEventListener("keydown", cerrarConEsc);
  }, [abierto]);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensajes, enviando, abierto]);

  async function enviar(contenido: string) {
    const pregunta = contenido.trim();
    if (!pregunta || enviando || agotado) return;
    const historial: Mensaje[] = [...mensajes, { role: "user", content: pregunta }];
    setMensajes(historial);
    setTexto("");
    setError("");
    setEnviando(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historial.slice(1) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { reply } = (await res.json()) as { reply: string };
      setMensajes([...historial, { role: "assistant", content: reply }]);
    } catch {
      // Se quita la pregunta fallida para poder reintentarla sin duplicarla.
      setMensajes(mensajes);
      setTexto(pregunta);
      setError("No pude responder. Intenta de nuevo o continúa por WhatsApp.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-3">
      {abierto && (
        <div
          id="chat-xayac"
          role="dialog"
          aria-label="Chat con el asistente de Xayac"
          className="flex max-h-[min(32rem,calc(100dvh-7rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-neutral-900 text-neutral-100 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 py-2 pr-2 pl-4">
            <div>
              <p className="text-sm font-semibold">Asistente de Xayac</p>
              <p className="text-xs text-neutral-400">Con tecnología de QuickTurno</p>
            </div>
            <button
              type="button"
              onClick={() => { setAbierto(false); boton.current?.focus(); }}
              aria-label="Cerrar chat"
              className="grid size-11 cursor-pointer place-items-center rounded-lg text-neutral-400 hover:text-white"
            >
              <X size={18} aria-hidden />
            </button>
          </div>

          <div ref={lista} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4 text-sm">
            {mensajes.map((m, i) => (
              <p
                key={i}
                className={`max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap [overflow-wrap:anywhere] ${
                  m.role === "user" ? "self-end bg-emerald-700 text-white" : "self-start bg-white/10"
                }`}
              >
                {m.content}
              </p>
            ))}
            {enviando && <p className="self-start text-neutral-400">Escribiendo…</p>}
            {botActivo && preguntas === 0 && (
              <div className="mt-1 flex flex-wrap gap-2">
                {SUGERENCIAS.map((s) => (
                  <button key={s} type="button" onClick={() => enviar(s)}
                    className="min-h-11 cursor-pointer rounded-full border border-white/20 px-3 hover:bg-white/10">
                    {s}
                  </button>
                ))}
              </div>
            )}
            {agotado && <p className="text-neutral-400">Sigamos la conversación por WhatsApp.</p>}
            {error && <p role="alert" className="text-red-400">{error}</p>}
          </div>

          {botActivo && (
            <form onSubmit={(e) => { e.preventDefault(); void enviar(texto); }} className="flex gap-2 border-t border-white/10 p-3">
              <input
                ref={entrada}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={400}
                disabled={agotado}
                aria-label="Escribe tu mensaje"
                placeholder="Escribe tu mensaje…"
                autoComplete="off"
                className="h-11 min-w-0 flex-1 rounded-lg border border-white/20 bg-black/40 px-3 text-base disabled:opacity-50"
              />
              <button type="submit" disabled={!texto.trim() || enviando || agotado} aria-label="Enviar"
                className="grid size-11 cursor-pointer place-items-center rounded-lg bg-emerald-700 text-white disabled:cursor-default disabled:opacity-40">
                <Send size={18} aria-hidden />
              </button>
            </form>
          )}

          <div className="border-t border-white/10 p-3">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer"
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#25d366] px-4 text-sm font-semibold text-neutral-950">
              <MessageCircle size={18} aria-hidden />
              {botActivo ? "Continuar en WhatsApp" : "Chatear en WhatsApp"}
            </a>
          </div>
        </div>
      )}

      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-label={abierto ? "Cerrar chat" : "Abrir chat"}
        aria-expanded={abierto}
        aria-controls="chat-xayac"
        className="grid size-14 cursor-pointer place-items-center rounded-full bg-[#25d366] text-neutral-950 shadow-lg shadow-black/50 transition-transform motion-safe:hover:scale-105"
      >
        {abierto ? <X size={26} aria-hidden /> : <MessageCircle size={28} aria-hidden />}
      </button>
    </div>
  );
}
