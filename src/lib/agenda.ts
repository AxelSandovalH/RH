// Reserva de la demo en QuickTurno (negocio axel-sandoval-dev). Los identificadores son públicos:
// aparecen en https://www.quickturno.app/book/axel-sandoval-dev. No requiere claves.
export const QUICKTURNO = "https://www.quickturno.app";
export const RESERVA = {
  slug: "axel-sandoval-dev",
  servicio: "54d9eaa6-1236-48b6-8581-6ea775432af7", // Demo del checador de asistencia (10 min)
  consultor: "1e7a0822-e29e-4ec1-bc71-691bb5b7a244", // Axel Sandoval
};
export const PAGINA_RESERVA = `${QUICKTURNO}/book/${RESERVA.slug}`;
export const ZONA_HORARIA = "America/Mexico_City"; // Zona Centro, UTC-6 (sin horario de verano)
export const DIAS_VISIBLES = 14;

export const esFecha = (f: unknown): f is string => typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f);

/** Número de WhatsApp como lo guarda QuickTurno (México: 521 + 10 dígitos); null si no es válido. */
export function telefono(texto: string): string | null {
  const d = texto.replace(/\D/g, "");
  const internacional = texto.trim().startsWith("+") && !d.startsWith("52");
  if (internacional) return d.length >= 8 && d.length <= 15 ? d : null;
  const nacional = d.length === 10 ? d : /^521?\d{10}$/.test(d) ? d.slice(-10) : null;
  return nacional && `521${nacional}`;
}
