"use client";

import { useEffect, useState } from "react";
import { Check, LocateFixed, MapPin } from "lucide-react";
import { TZ, fmtHora } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

type Marca = { tipo: "entrada" | "salida"; fecha: string; ubicacion: string | null };
export type DatosChecador = { nombre: string; hoy: Marca[] };
type Respuesta =
  | { ok: true; tipo: Marca["tipo"]; hora: string; ubicacion: string; duplicada?: boolean }
  | { ok: false; error: string };

const NOMBRE = { entrada: "Entrada", salida: "Salida" };

const ubicar = () =>
  new Promise<GeolocationPosition>((ok, mal) => {
    if (!navigator.geolocation) return mal(new Error("Este celular no permite obtener la ubicación."));
    navigator.geolocation.getCurrentPosition(ok, (e) => mal(new Error(
      e.code === e.PERMISSION_DENIED
        ? "Da permiso de ubicación a esta página para poder checar."
        : "No se pudo obtener tu ubicación. Sal a un lugar abierto e intenta de nuevo.",
    )), { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 });
  });

export function Checador({ inicial }: { inicial: DatosChecador }) {
  const [hoy, setHoy] = useState(inicial.hoy);
  const [ahora, setAhora] = useState<Date | null>(null);
  const [paso, setPaso] = useState<null | "ubicando" | "registrando">(null);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<Extract<Respuesta, { ok: true }> | null>(null);

  useEffect(() => {
    const tick = () => setAhora(new Date());
    const primero = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(primero);
      clearInterval(t);
    };
  }, []);

  const siguiente = hoy.at(-1)?.tipo === "entrada" ? "salida" : "entrada";

  async function checar() {
    setError(null);
    setPaso("ubicando");
    try {
      const { coords } = await ubicar();
      setPaso("registrando");
      const { data, error } = await createClient().rpc("registrar_checada_app", {
        p_lat: coords.latitude, p_lng: coords.longitude, p_precision: coords.accuracy,
      });
      if (error) throw new Error("Sin conexión con el servidor. Intenta de nuevo.");
      const r = data as Respuesta;
      if (!r.ok) throw new Error(r.error);
      if (!r.duplicada) setHoy((h) => [...h, { tipo: r.tipo, fecha: r.hora, ubicacion: r.ubicacion }]);
      setListo(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo registrar. Intenta de nuevo.");
    } finally {
      setPaso(null);
    }
  }

  if (listo) {
    return (
      <div role="status" className="my-auto flex flex-col items-center text-center">
        <span className="grid size-24 place-items-center rounded-full bg-emerald-400 text-neutral-950"><Check size={48} strokeWidth={2.5} aria-hidden /></span>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">{listo.duplicada ? "Ya estaba registrada" : `${NOMBRE[listo.tipo]} registrada`}</h1>
        <p className="mt-2 text-lg text-neutral-400">{inicial.nombre}</p>
        <p className="mt-8 text-6xl font-semibold tracking-tight tabular-nums">{fmtHora(listo.hora)}</p>
        <p className="mt-4 flex items-center gap-2 text-emerald-400"><MapPin size={18} aria-hidden /> {listo.ubicacion}</p>
        <button onClick={() => setListo(null)} className="mt-12 min-h-12 rounded-xl border border-white/15 px-8 font-medium">Listo</button>
      </div>
    );
  }

  return (
    <>
      <p className="text-neutral-400">Hola,</p>
      <h1 className="text-2xl font-semibold tracking-tight">{inicial.nombre}</h1>
      <div className="my-auto py-10 text-center">
        <p className="min-h-[1em] text-6xl leading-none font-semibold tracking-tight tabular-nums">{ahora && fmtHora(ahora.toISOString())}</p>
        <p className="mt-3 min-h-6 text-neutral-400 first-letter:uppercase">
          {ahora?.toLocaleDateString("es-MX", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" })}
        </p>
        <button onClick={checar} disabled={!!paso}
          className="mt-10 flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-400 px-6 text-lg font-semibold text-neutral-950 disabled:opacity-60">
          <LocateFixed size={22} aria-hidden />
          {paso === "ubicando" ? "Buscando tu ubicación…" : paso === "registrando" ? "Registrando…" : `Registrar ${siguiente}`}
        </button>
        <p className="mt-4 text-sm text-neutral-500">Tu ubicación se consulta sólo al checar.</p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-400">{error}</p>}
      </div>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="font-mono text-xs tracking-[0.2em] text-emerald-400 uppercase">Hoy</h2>
        {hoy.length ? (
          <ul className="mt-3 divide-y divide-white/10 text-sm">
            {hoy.map((m) => (
              <li key={m.fecha} className="flex justify-between gap-3 py-2">
                <span>{NOMBRE[m.tipo]} <span className="text-neutral-500">· {m.ubicacion ?? "—"}</span></span>
                <span className="text-neutral-400 tabular-nums">{fmtHora(m.fecha)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-neutral-500">Aún no has checado</p>
        )}
      </section>
    </>
  );
}
