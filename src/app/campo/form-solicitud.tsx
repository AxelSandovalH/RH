"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { enviarSolicitud, type Renglon, type ResultadoEnvio } from "./acciones";

type Articulo = { sku: string; prenda: string; talla: string; libre: number };
type Empleado = {
  id_empleado: string; nombre: string; puesto: string | null; servicio: string | null; cliente: string | null;
  fecha_ingreso: string | null;
  talla_camisa: string | null; talla_polo: string | null; talla_pantalon: string | null;
  talla_calzado: string | null; talla_chaleco: string | null; talla_casco: string | null;
};

const CAMPOS =
  "id_empleado, nombre, puesto, servicio, cliente, fecha_ingreso, talla_camisa, talla_polo, talla_pantalon, talla_calzado, talla_chaleco, talla_casco";

const plano = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Talla registrada del empleado para esa prenda. */
function tallaDe(e: Empleado, prenda: string): string | null {
  const p = plano(prenda);
  if (/polo|playera/.test(p)) return e.talla_polo;
  if (/camisa/.test(p)) return e.talla_camisa;
  if (/pantalon/.test(p)) return e.talla_pantalon;
  if (/calzado|bota|zapato/.test(p)) return e.talla_calzado;
  if (/chaleco/.test(p)) return e.talla_chaleco;
  if (/casco/.test(p)) return e.talla_casco;
  return null;
}

export function FormSolicitud({ inventario }: { inventario: Articulo[] }) {
  const [texto, setTexto] = useState("");
  const [resultados, setResultados] = useState<Empleado[] | null>(null);
  const [errorBusqueda, setErrorBusqueda] = useState(false);
  const [empleado, setEmpleado] = useState<Empleado | null>(null);
  const [items, setItems] = useState<Renglon[]>([]);
  const [revision, setRevision] = useState<{ clave: string; alertas: string[] | null } | null>(null);
  const [justificacion, setJustificacion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoEnvio | null>(null);

  const busqueda = texto.replace(/[,()*%\\"]/g, " ").trim();
  const clave = empleado && items.length ? JSON.stringify([empleado.id_empleado, items]) : "";

  // Búsqueda: espera a que deje de escribir y descarta respuestas viejas
  useEffect(() => {
    if (empleado || busqueda.length < 2) return;
    let vigente = true;
    const t = setTimeout(async () => {
      const { data, error } = await createClient()
        .from("empleados").select(CAMPOS).eq("estatus", "activo")
        .or(`nombre.ilike.%${busqueda}%,id_empleado.ilike.%${busqueda}%,servicio.ilike.%${busqueda}%`)
        .order("nombre").limit(8);
      if (!vigente) return;
      setErrorBusqueda(!!error);
      setResultados(error ? [] : (data as Empleado[]));
    }, 300);
    return () => { vigente = false; clearTimeout(t); };
  }, [busqueda, empleado]);

  // Alertas antes de enviar. El servidor las vuelve a revisar.
  useEffect(() => {
    if (!clave) return;
    let vigente = true;
    const t = setTimeout(async () => {
      const [p_empleado, p_items] = JSON.parse(clave);
      const { data, error } = await createClient().rpc("revisar_solicitud", { p_empleado, p_items });
      if (vigente) setRevision({ clave, alertas: error ? null : (data as string[]) });
    }, 300);
    return () => { vigente = false; clearTimeout(t); };
  }, [clave]);

  const actual = revision?.clave === clave && clave ? revision : null;
  const alertas = actual?.alertas ?? [];
  const pideJustificacion = alertas.some((a) => a.startsWith("LIMITE_ANUAL"));
  const prendas = [...new Set(inventario.map((i) => i.prenda))];

  function elegir(e: Empleado | null) {
    setEmpleado(e);
    setItems([]);
    setJustificacion("");
    setResultado(null);
    if (!e) { setTexto(""); setResultados(null); }
  }

  function alternar(prenda: string) {
    setResultado(null);
    const puesto = items.find((r) => inventario.find((i) => i.sku === r.sku)?.prenda === prenda);
    if (puesto) return setItems(items.filter((r) => r !== puesto));
    const tallas = inventario.filter((i) => i.prenda === prenda);
    const talla = empleado && tallaDe(empleado, prenda);
    const propia = talla ? tallas.find((i) => plano(i.talla) === plano(talla)) : undefined;
    const sku = propia?.sku ?? (tallas.length === 1 ? tallas[0].sku : "");
    if (sku) return setItems([...items, { sku, cantidad: 1 }]);
    setSinTalla([...sinTalla, prenda]);
  }
  // Prendas elegidas cuya talla no está registrada o no existe en inventario
  const [sinTalla, setSinTalla] = useState<string[]>([]);

  async function enviar() {
    if (!empleado) return;
    setEnviando(true);
    setResultado(null);
    try {
      const r = await enviarSolicitud(empleado.id_empleado, items, justificacion);
      if (r.ok) { elegir(null); setSinTalla([]); }
      setResultado(r);
    } catch {
      setResultado({ ok: false, mensaje: "Sin conexión. Revisa en «Mis solicitudes» antes de reintentar." });
    }
    setEnviando(false);
  }

  const campo = "w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-3 text-base";
  const aviso = resultado && (
    <p role="status" className={`rounded-lg p-3 text-sm ${resultado.ok ? "bg-emerald-400/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
      {resultado.mensaje}
    </p>
  );

  if (!empleado) {
    return (
      <section className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold">Nueva solicitud</h1>
        {aviso}
        <input value={texto} onChange={(e) => { setTexto(e.target.value); setResultados(null); }} className={campo}
          placeholder="Nombre, número o servicio" aria-label="Buscar colaborador" />
        {busqueda.length >= 2 && (
          <ul className="divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
            {resultados?.map((e) => (
              <li key={e.id_empleado}>
                <button onClick={() => { elegir(e); setSinTalla([]); }} className="w-full px-3 py-3 text-left hover:bg-white/[0.03]">
                  <span className="block font-medium">{e.nombre}</span>
                  <span className="text-sm text-neutral-400">{[e.id_empleado, e.puesto, e.servicio].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))}
            {!resultados?.length && (
              <li className="px-3 py-3 text-sm text-neutral-400">
                {!resultados ? "Buscando…" : errorBusqueda ? "No se pudo buscar. Intenta de nuevo." : "Sin colaboradores activos con ese dato"}
              </li>
            )}
          </ul>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="text-sm text-neutral-400">
          <p className="text-lg font-semibold text-neutral-100">{empleado.nombre}</p>
          <p>{[empleado.id_empleado, empleado.puesto, empleado.servicio, empleado.cliente].filter(Boolean).join(" · ")}</p>
          {empleado.fecha_ingreso && <p>Ingreso: {empleado.fecha_ingreso.split("-").reverse().join("/")}</p>}
        </div>
        <button onClick={() => { elegir(null); setSinTalla([]); }} disabled={enviando} aria-label="Cambiar colaborador" className="p-2 text-neutral-400"><X size={20} /></button>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Prendas</p>
        {prendas.length === 0 && <p className="text-sm text-neutral-400">RH aún no registra prendas.</p>}
        {prendas.map((prenda) => {
          const tallas = inventario.filter((i) => i.prenda === prenda);
          const renglon = items.find((r) => tallas.some((i) => i.sku === r.sku));
          const pendiente = sinTalla.includes(prenda) && !renglon;
          const articulo = tallas.find((i) => i.sku === renglon?.sku);
          const marcada = !!renglon || pendiente;
          const cambiar = (sku: string, cantidad: number) => {
            setResultado(null);
            setSinTalla(sinTalla.filter((p) => p !== prenda));
            const nuevo = { sku, cantidad };
            setItems(renglon ? items.map((r) => (r === renglon ? nuevo : r)) : [...items, nuevo]);
          };
          return (
            <div key={prenda} className={`rounded-xl border bg-white/[0.03] p-3 ${marcada ? "border-emerald-400" : "border-white/10"}`}>
              <label className="flex items-center gap-3 py-1">
                <input type="checkbox" checked={marcada} disabled={enviando} className="size-5 accent-emerald-400"
                  onChange={() => (pendiente ? setSinTalla(sinTalla.filter((p) => p !== prenda)) : alternar(prenda))} />
                <span className="capitalize">{prenda}</span>
              </label>
              {marcada && (
                <div className="mt-2 flex gap-2">
                  <select aria-label={`Talla de ${prenda}`} value={renglon?.sku ?? ""} disabled={enviando}
                    onChange={(e) => cambiar(e.target.value, renglon?.cantidad ?? 1)} className={campo}>
                    {!renglon && <option value="" disabled>Elige talla</option>}
                    {tallas.map((i) => <option key={i.sku} value={i.sku}>Talla {i.talla}</option>)}
                  </select>
                  <select aria-label={`Cantidad de ${prenda}`} value={renglon?.cantidad ?? 1} disabled={!renglon || enviando}
                    onChange={(e) => renglon && cambiar(renglon.sku, Number(e.target.value))} className={`${campo} max-w-24`}>
                    {[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}
                  </select>
                </div>
              )}
              {pendiente && <p className="mt-2 text-xs text-amber-300">No hay talla registrada que coincida; elígela.</p>}
              {articulo && renglon && articulo.libre < renglon.cantidad && (
                <p className="mt-2 text-xs text-amber-300">Sin existencia suficiente: si RH autoriza, quedará en espera.</p>
              )}
            </div>
          );
        })}
      </div>

      {alertas.length > 0 && (
        <div className="rounded-lg bg-amber-400/10 p-3 text-sm text-amber-300">
          <p className="font-medium">RH tendrá que autorizar una excepción:</p>
          {alertas.map((a) => (
            <p key={a}>• {a.replace("LIMITE_ANUAL: ", "").replace("ARTICULO_6_MESES: ", "Mismo artículo en 6 meses: ")}</p>
          ))}
        </div>
      )}
      {actual && !actual.alertas && <p className="text-sm text-amber-300">No se pudieron revisar las alertas; se revisarán al enviar.</p>}

      {items.length > 0 && (
        <label className="text-sm">
          <span className="mb-1 block font-medium">Justificación {pideJustificacion ? "(obligatoria)" : "(opcional)"}</span>
          <textarea value={justificacion} onChange={(e) => setJustificacion(e.target.value)} disabled={enviando} rows={2} maxLength={500}
            className={campo} placeholder="Desgaste, extravío, cambio de cliente…" />
        </label>
      )}

      {aviso}
      <button onClick={enviar}
        disabled={enviando || !items.length || !actual || sinTalla.some((p) => !items.some((r) => inventario.find((i) => i.sku === r.sku)?.prenda === p)) || (pideJustificacion && !justificacion.trim())}
        className="rounded-lg bg-emerald-400 px-4 py-4 font-semibold text-neutral-950 disabled:opacity-50">
        {enviando ? "Enviando…" : items.length && !actual ? "Revisando…" : "Enviar a RH"}
      </button>
    </section>
  );
}
