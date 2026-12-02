"use client";

import { Inter } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DIAS_VISIBLES, PAGINA_RESERVA, telefono, ZONA_HORARIA } from "@/lib/agenda";
import "./agenda.css";

const inter = Inter({ subsets: ["latin"] });

const ANTICIPO = "$100 MXN"; // se configura en QuickTurno; aquí sólo se anuncia
const REVISA = "Revisa tu nombre y tu WhatsApp (10 dígitos).";

/** Los próximos días, contados en la hora Zona Centro. */
function proximosDias() {
  const [a, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_HORARIA }).format(new Date()).split("-").map(Number);
  return Array.from({ length: DIAS_VISIBLES }, (_, i) => {
    const dia = new Date(Date.UTC(a, m - 1, d + i, 12));
    return {
      iso: dia.toISOString().slice(0, 10),
      nombre: new Intl.DateTimeFormat("es-MX", { weekday: "short", timeZone: "UTC" }).format(dia).replace(".", ""),
      numero: dia.getUTCDate(),
    };
  });
}

/** "17:30" → "5:30 p.m." */
function hora12(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
}

/** Enlace que abre la agenda de la demo. Sin JavaScript lleva a la página de reserva de QuickTurno. */
export function BotonAgenda({ whatsapp, className, children }: { whatsapp: string; className?: string; children: React.ReactNode }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <a
        href={PAGINA_RESERVA}
        data-cta=""
        className={className}
        aria-haspopup="dialog"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          setAbierta(true);
        }}
      >
        {children}
      </a>
      {abierta && createPortal(<Agenda whatsapp={whatsapp} cerrar={() => setAbierta(false)} />, document.body)}
    </>
  );
}

function Agenda({ whatsapp, cerrar }: { whatsapp: string; cerrar: () => void }) {
  const [dias] = useState(proximosDias);
  const [paso, setPaso] = useState(0);
  const [dia, setDia] = useState(0);
  const [consulta, setConsulta] = useState(0); // para volver a pedir horarios
  const [horarios, setHorarios] = useState<{ de: string; lista: string[] | null }>({ de: "", lista: null });
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [numero, setNumero] = useState("");
  const [trampa, setTrampa] = useState("");
  const [error, setError] = useState<{ texto: string; conWhatsApp?: boolean } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const alCerrar = useRef(cerrar);

  const fecha = dias[dia].iso;
  const clave = `${fecha}#${consulta}`;
  const lista = horarios.de === clave ? horarios.lista : null; // null: todavía buscando
  const resumen = `${dias[dia].nombre} ${dias[dia].numero}${hora ? `, ${hora12(hora)}` : ""}`;

  // Bloquea la página de atrás, cierra con Escape y devuelve el foco al salir.
  useEffect(() => {
    alCerrar.current = cerrar;
  });
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") alCerrar.current();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", escape);
    caja.current?.focus();
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", escape);
      antes?.focus();
    };
  }, []);

  useEffect(() => {
    const control = new AbortController();
    fetch(`/api/agenda/slots?date=${fecha}`, { signal: control.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        setHorarios({ de: clave, lista: ((await res.json()) as { slots: string[] }).slots });
      })
      .catch(() => {
        if (control.signal.aborted) return;
        setHorarios({ de: clave, lista: [] });
        setError({ texto: "No pude cargar los horarios. Intenta de nuevo o escríbenos por", conWhatsApp: true });
      });
    return () => control.abort();
  }, [fecha, clave]);

  function ir(destino: number) {
    setError(null);
    setPaso(destino);
  }

  async function reservar() {
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/agenda/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: fecha, slot: hora, name: nombre.trim(), phone: numero, website: trampa }),
      });
      const datos = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; requiresPayment?: boolean; checkoutUrl?: string };
      if (res.status === 409) {
        setHora("");
        setConsulta((n) => n + 1);
        setPaso(0);
        setError({ texto: "Ese horario se acaba de ocupar. Elige otro." });
      } else if (datos.error === "phone") {
        setPaso(1);
        setError({ texto: REVISA });
      } else if (!res.ok || !datos.ok) {
        throw new Error(String(res.status));
      } else if (datos.requiresPayment && datos.checkoutUrl) {
        window.location.href = datos.checkoutUrl;
        return;
      } else {
        setListo(true);
      }
    } catch {
      setError({ texto: "No pude reservar tu lugar. Escríbenos por", conWhatsApp: true });
    }
    setEnviando(false);
  }

  const aviso = error && (
    <p className="ag-err" role="alert">
      {error.texto}{" "}
      {error.conWhatsApp && <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
    </p>
  );

  return (
    <div ref={caja} tabIndex={-1} data-lenis-prevent className={`${inter.className} ag`} role="dialog" aria-modal="true" aria-label="Agenda tu demo">
      <div className="ag-top">
        <div className="ag-bar" aria-hidden>
          <span style={{ width: `${((listo ? 3 : paso + 1) / 3) * 100}%` }} />
        </div>
        <button type="button" className="ag-x" onClick={cerrar} aria-label="Cerrar">×</button>
      </div>

      <div className="ag-body">
        {listo ? (
          <>
            <p className="ag-count">Listo</p>
            <h2 className="ag-q">Tu demo quedó agendada.</h2>
            <p className="ag-note">{resumen} (hora Zona Centro, UTC-6). Te escribimos por WhatsApp para mandarte el enlace de la videollamada.</p>
            <div className="ag-actions">
              <button type="button" className="ag-next" onClick={cerrar}>Cerrar</button>
            </div>
          </>
        ) : paso === 0 ? (
          <>
            <p className="ag-count">1 de 3</p>
            <h2 className="ag-q">Elige día y hora.</h2>
            <div className="ag-days" role="group" aria-label="Día">
              {dias.map((d, i) => (
                <button key={d.iso} type="button" className="ag-chip ag-day" aria-pressed={i === dia}
                  onClick={() => { setDia(i); setHora(""); setError(null); }}>
                  <small>{d.nombre}</small>
                  <b>{d.numero}</b>
                </button>
              ))}
            </div>
            <div className="ag-slots" role="group" aria-label="Hora">
              {lista === null && <p className="ag-note">Buscando horarios…</p>}
              {lista?.length === 0 && !error && <p className="ag-note">No hay horarios este día. Prueba con otro.</p>}
              {lista?.map((h) => (
                <button key={h} type="button" className="ag-chip" aria-pressed={h === hora} onClick={() => setHora(h)}>{hora12(h)}</button>
              ))}
            </div>
            <p className="ag-note">Hora Zona Centro (UTC-6). Videollamada de 10 minutos.</p>
            {aviso}
            <div className="ag-actions">
              <button type="button" className="ag-next" disabled={!hora} onClick={() => ir(1)}>Continuar →</button>
            </div>
          </>
        ) : paso === 1 ? (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (nombre.trim() && telefono(numero)) ir(2);
              else setError({ texto: REVISA });
            }}
          >
            <p className="ag-count">2 de 3</p>
            <h2 className="ag-q">¿Quién asiste?</h2>
            <div className="ag-fields">
              <input className="ag-input" placeholder="Tu nombre" aria-label="Tu nombre" autoComplete="name" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} />
              <input className="ag-input" placeholder="Tu WhatsApp (10 dígitos)" aria-label="Tu WhatsApp (10 dígitos)" type="tel" inputMode="tel" autoComplete="tel" value={numero} onChange={(e) => setNumero(e.target.value)} />
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden value={trampa} onChange={(e) => setTrampa(e.target.value)} style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} />
            </div>
            {aviso}
            <div className="ag-actions">
              <button type="button" className="ag-back" onClick={() => ir(0)}>← Atrás</button>
              <button type="submit" className="ag-next">Continuar →</button>
            </div>
          </form>
        ) : (
          <>
            <p className="ag-count">3 de 3</p>
            <h2 className="ag-q">Confirma tu demo.</h2>
            <div className="ag-sum">
              <b>{resumen}</b>
              <span>Hora Zona Centro (UTC-6) · 10 minutos</span>
              <span>{nombre} · {numero}</span>
            </div>
            <p className="ag-note">
              Para apartar tu lugar se hace un pago de {ANTICIPO} en una página segura de Stripe; tu horario se reserva unos minutos mientras pagas. Si después compras el checador, este pago se acredita.
            </p>
            {aviso}
            <div className="ag-actions">
              <button type="button" className="ag-back" onClick={() => ir(1)} disabled={enviando}>← Atrás</button>
              <button type="button" className="ag-next" onClick={reservar} disabled={enviando}>
                {enviando ? "Reservando…" : "Reservar y pagar"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
