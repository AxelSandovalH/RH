/** Qué cuenta como celular en la landing; igual que `max-md:pointer-coarse:` en las clases. */
export const CELULAR = "(pointer: coarse) and (max-width: 767px)";

const CLAVE = 12; // cada cuántos cuadros se deja uno siempre listo, para cuando se desliza muy rápido
const DETRAS = 6; // cuadros listos alrededor del actual, según hacia dónde va el giro
const DELANTE = 18;
const DESCARGAS = 5; // a la vez
const DECODIFICA = 3;

/**
 * Secuencia del giro para celulares. Baja los cuadros comprimidos y sólo mantiene decodificados los
 * cercanos al que se ve, más algunos repartidos: así dibujar no espera a decodificar y la memoria no se
 * llena (los 195 cuadros abiertos a la vez ocuparían cientos de MB). `alLlegar` avisa que hay un cuadro nuevo.
 */
export function cuadrosCelular(total: number, ruta: (i: number) => string, alLlegar: () => void) {
  const archivos: (Blob | undefined)[] = Array(total);
  const listos = new Map<number, ImageBitmap>();
  const abriendo = new Set<number>();
  const corte = new AbortController();
  const esClave = (i: number) => i % CLAVE === 0 || i === total - 1;
  let centro = 0;
  let sentido = 1;

  const todos = Array.from({ length: total }, (_, i) => i);
  // Primero los repartidos (el giro completo cuanto antes) y luego el resto, en orden.
  const cola = [...todos.filter(esClave), ...todos.filter((i) => !esClave(i))];

  async function bajar() {
    for (let i = cola.shift(); i !== undefined && !corte.signal.aborted; i = cola.shift()) {
      try {
        const r = await fetch(ruta(i), { signal: corte.signal, priority: "low" });
        if (r.ok) archivos[i] = await r.blob();
      } catch {
        continue; // sin ese cuadro se usa el más cercano
      }
      abrir();
    }
  }

  const haceFalta = (i: number) => {
    const d = (i - centro) * sentido;
    return esClave(i) || (d >= -DETRAS && d <= DELANTE);
  };

  /** Decodifica los que hacen falta, del más cercano al más lejano. */
  function abrir() {
    if (corte.signal.aborted || abriendo.size >= DECODIFICA) return;
    const faltan = todos
      .filter((i) => archivos[i] && !listos.has(i) && !abriendo.has(i) && haceFalta(i))
      .sort((a, b) => Math.abs(a - centro) - Math.abs(b - centro));
    for (const i of faltan.slice(0, DECODIFICA - abriendo.size)) {
      abriendo.add(i);
      createImageBitmap(archivos[i]!)
        .then((mapa) => {
          if (corte.signal.aborted || !haceFalta(i)) return mapa.close();
          listos.set(i, mapa);
          alLlegar();
        })
        .catch(() => (archivos[i] = undefined))
        .finally(() => {
          abriendo.delete(i);
          abrir();
        });
    }
  }

  for (let n = 0; n < DESCARGAS; n++) void bajar();

  return {
    /** El cuadro listo más cercano al pedido; de paso prepara los que siguen y suelta los lejanos. */
    pedir(i: number): { cuadro: number; mapa: ImageBitmap } | null {
      if (i !== centro) {
        sentido = i > centro ? 1 : -1;
        centro = i;
        for (const [k, mapa] of listos) {
          if (haceFalta(k)) continue;
          mapa.close();
          listos.delete(k);
        }
        abrir();
      }
      let mejor = -1;
      for (const k of listos.keys()) if (mejor < 0 || Math.abs(k - i) < Math.abs(mejor - i)) mejor = k;
      return mejor < 0 ? null : { cuadro: mejor, mapa: listos.get(mejor)! };
    },
    cerrar() {
      corte.abort();
      listos.forEach((mapa) => mapa.close());
      listos.clear();
    },
  };
}
