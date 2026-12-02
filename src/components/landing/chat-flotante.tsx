"use client";

import { Inter } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import "./chat-flotante.css";
import { salpicarBoton } from "./salpicadura";

const inter = Inter({ subsets: ["latin"] });

type Mensaje = { role: "assistant" | "user"; content: string };

const SALUDO =
  "Hola, soy el asistente de Xayac. Funciono con QuickTurno. Puedo contarte cómo funciona el checador y ayudarte a agendar una demo. ¿Qué necesita tu negocio?";
const SUGERENCIAS = ["Quiero una demo", "¿Cómo funciona?", "¿Qué es QuickTurno?"];
const MAX_PREGUNTAS = 8;
const CLAVE_CHAT = "xayac-chat:v1";
const CLAVE_GLOBO = "xayac-chat-globo";
const MORADO_QT = "#7c3aed"; // el morado de QuickTurno (--qt en el CSS)

const IconoWhatsApp = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.5A9.9 9.9 0 1 0 12.04 2zm5.8 14.05c-.25.7-1.45 1.33-2 1.4-.52.08-1.17.1-1.9-.12-.44-.14-1-.33-1.73-.64-3.04-1.3-5-4.37-5.15-4.57-.15-.2-1.23-1.63-1.23-3.1s.78-2.2 1.05-2.5c.28-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.52.25.6.85 2.07.92 2.22.08.15.13.33.03.52-.1.2-.15.32-.3.5-.15.17-.32.38-.45.5-.15.15-.3.3-.13.6.18.3.77 1.27 1.65 2.05 1.13 1 2.08 1.3 2.38 1.45.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.22.57.35.08.12.08.72-.17 1.4z" />
  </svg>
);

/** Chat flotante con el asistente (vía /api/chat) y salida a WhatsApp. */
export function ChatFlotante({ whatsapp }: { whatsapp: string }) {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ role: "assistant", content: SALUDO }]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [nota, setNota] = useState("");
  const [globo, setGlobo] = useState(false);
  const [enPie, setEnPie] = useState(false);
  const lista = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const preguntas = mensajes.filter((m) => m.role === "user").length;
  const agotado = preguntas >= MAX_PREGUNTAS;

  function quitarGlobo() {
    setGlobo(false);
    try {
      sessionStorage.setItem(CLAVE_GLOBO, "1");
    } catch {}
  }

  async function enviar(contenido: string) {
    const pregunta = contenido.trim();
    if (!pregunta || enviando || agotado) return;
    const historial: Mensaje[] = [...mensajes, { role: "user", content: pregunta }];
    setMensajes(historial);
    setTexto("");
    setEnviando(true);
    setNota("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historial.slice(1) }),
      });
      if (res.status === 429) return setNota("El asistente llegó a su límite por hoy. Escríbenos por WhatsApp.");
      if (!res.ok) throw new Error(String(res.status));
      const { reply } = (await res.json()) as { reply: string };
      setMensajes([...historial, { role: "assistant", content: reply }]);
    } catch {
      setNota("No pude responder ahora. Escríbenos por WhatsApp.");
    } finally {
      setEnviando(false);
    }
  }

  // La conversación se conserva mientras dure la pestaña.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const guardado = JSON.parse(sessionStorage.getItem(CLAVE_CHAT) ?? "null");
        if (Array.isArray(guardado) && guardado.length > 1) setMensajes(guardado);
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (mensajes.length > 1) {
      try {
        sessionStorage.setItem(CLAVE_CHAT, JSON.stringify(mensajes));
      } catch {}
    }
  }, [mensajes]);

  // Globo de invitación a los 6 segundos, una vez por sesión.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(CLAVE_GLOBO) === "1") return;
    } catch {}
    const t = setTimeout(() => setGlobo(true), 6000);
    return () => clearTimeout(t);
  }, []);

  // El botón se aparta cuando se ve el pie de página.
  useEffect(() => {
    const pie = document.querySelector("footer");
    if (!pie) return;
    const observador = new IntersectionObserver(([e]) => setEnPie(e.isIntersecting), { threshold: 0.05 });
    observador.observe(pie);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensajes, enviando, abierto]);

  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("keydown", cerrar);
    return () => document.removeEventListener("keydown", cerrar);
  }, [abierto]);

  return (
    <div className={`${inter.className} waf${!abierto && enPie ? " waf-hide" : ""}`}>
      {abierto && (
        <div className="sc sc-qt" data-lenis-prevent role="dialog" aria-label="Asistente de Xayac">
          <div className="qtc-head sc-head">
            <span className="qtc-av sc-av" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/chat/qt-logo.svg" alt="" width={18} height={22} />
            </span>
            <div>
              <strong>Asistente de Xayac</strong>
              <small>
                Con tecnología de{" "}
                <a href="https://www.quickturno.app" target="_blank" rel="noopener noreferrer">QuickTurno</a>
              </small>
            </div>
            <button type="button" className="sc-x" onClick={() => setAbierto(false)} aria-label="Cerrar chat">×</button>
          </div>

          <div className="qtc-body sc-body" ref={lista} aria-live="polite">
            {mensajes.map((m, i) => (
              <div key={i} className={`qtc-m qtc-${m.role}`}>{m.content}</div>
            ))}
            {enviando && (
              <div className="qtc-m qtc-assistant qtc-typing" aria-label="Escribiendo">
                <i /><i /><i />
              </div>
            )}
          </div>

          {mensajes.length === 1 && (
            <div className="qtc-chips">
              {SUGERENCIAS.map((s) => (
                <button key={s} type="button" onClick={() => enviar(s)}>{s}</button>
              ))}
            </div>
          )}
          {(nota || agotado) && (
            <p className="qtc-note" role="status">
              {nota || "Hasta aquí llega el asistente. Sigue la conversación por WhatsApp."}
            </p>
          )}
          {!agotado && (
            <form className="qtc-form" onSubmit={(e) => { e.preventDefault(); void enviar(texto); }}>
              <input
                ref={entrada}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Escribe tu mensaje..."
                aria-label="Escribe tu mensaje..."
                maxLength={400}
                disabled={enviando}
                autoComplete="off"
              />
              <button type="submit" disabled={enviando || !texto.trim()}>Enviar</button>
            </form>
          )}

          <div className="sc-foot">
            <a className="sc-wa" href={whatsapp} target="_blank" rel="noopener noreferrer">
              <IconoWhatsApp />
              Continuar en WhatsApp
            </a>
            {!agotado && preguntas > 0 && (
              <small>
                {MAX_PREGUNTAS - preguntas} {MAX_PREGUNTAS - preguntas === 1 ? "mensaje restante" : "mensajes restantes"}
              </small>
            )}
          </div>
        </div>
      )}

      {!abierto && globo && (
        <div className="waf-bubble" role="status">
          <button type="button" className="waf-x" onClick={quitarGlobo} aria-label="Cerrar">×</button>
          <button
            type="button"
            className="waf-bubble-btn"
            onClick={() => { salpicarBoton(boton.current!, MORADO_QT); quitarGlobo(); setAbierto(true); }}
          >
            ¿Tienes dudas? Pregúntale al asistente
          </button>
        </div>
      )}

      <button
        ref={boton}
        type="button"
        className={`${abierto ? "" : "waf-destello "}relative grid size-[58px] cursor-pointer place-items-center rounded-full border border-white/15 bg-zinc-900/80 text-white shadow-lg shadow-black/50 backdrop-blur-md transition-colors hover:border-white/40`}
        aria-label={abierto ? "Cerrar chat" : "Abrir chat"}
        aria-expanded={abierto}
        onClick={(e) => { salpicarBoton(e.currentTarget, MORADO_QT); quitarGlobo(); setAbierto(!abierto); }}
      >
        {abierto ? (
          <span className="waf-close" aria-hidden>×</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/chat/qt-logo.svg" alt="" width={22} height={27} className="opacity-90" />
        )}
      </button>
    </div>
  );
}
