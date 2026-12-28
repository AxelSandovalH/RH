// Piezas visuales compartidas del ERP.

export function Titulo({ children, descripcion }: { children: React.ReactNode; descripcion?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{children}</h1>
      {descripcion && <p className="mt-2 text-sm text-neutral-400">{descripcion}</p>}
    </div>
  );
}

export function Tarjeta({ titulo, children, className = "" }: { titulo?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 ${className}`}>
      {titulo && <h2 className="mb-4 font-mono text-xs tracking-[0.2em] text-emerald-400 uppercase">{titulo}</h2>}
      {children}
    </section>
  );
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-neutral-500">{children}</p>;
}

/** Tarjeta con una cifra. */
export function Cifra({ valor, texto, color = "" }: { valor: React.ReactNode; texto: string; color?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className={`text-3xl font-semibold tracking-tight tabular-nums ${color}`}>{valor}</p>
      <p className="mt-1 text-sm text-neutral-400">{texto}</p>
    </div>
  );
}

const CAMPO_FECHA = "rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm";

/** Filtro de periodo por URL (?desde=&hasta=). */
export function FiltroPeriodo({ desde, hasta, max }: { desde: string; hasta: string; max: string }) {
  return (
    <form className="mb-6 flex flex-wrap items-center gap-2 text-sm text-neutral-400">
      <label className="flex items-center gap-2">Del <input type="date" name="desde" defaultValue={desde} max={max} className={`${CAMPO_FECHA} text-neutral-100`} /></label>
      <label className="flex items-center gap-2">al <input type="date" name="hasta" defaultValue={hasta} max={max} className={`${CAMPO_FECHA} text-neutral-100`} /></label>
      <button className={`${CAMPO_FECHA} px-4 text-neutral-100`}>Ver</button>
    </form>
  );
}

const COLORES: Record<string, string> = {
  verde: "bg-emerald-400/10 text-emerald-400",
  azul: "bg-sky-400/10 text-sky-300",
  ambar: "bg-amber-400/10 text-amber-300",
  rojo: "bg-red-500/10 text-red-400",
  gris: "bg-white/[0.06] text-neutral-400",
};

export function Etiqueta({ color = "gris", children }: { color?: keyof typeof COLORES | string; children: React.ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${COLORES[color] ?? COLORES.gris}`}>{children}</span>;
}

export const TZ = "America/Mexico_City";

export function fmtHora(iso: string) {
  return new Date(iso).toLocaleTimeString("es-MX", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}

export function fmtFecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-MX", { timeZone: TZ, day: "numeric", month: "short" });
}

/** Inicio del día de hoy en la zona de operación, como ISO. */
export function inicioDeHoy(): string {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  return new Date(`${hoy}T00:00:00-06:00`).toISOString();
}
