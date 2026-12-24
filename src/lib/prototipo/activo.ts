/**
 * Enciende el prototipo (datos inventados). Sin esta variable, Xayac se ve y funciona como siempre,
 * aunque el código esté en `main`. Para verlo en una versión de prueba: NEXT_PUBLIC_PROTOTIPO=1.
 */
export const PROTOTIPO = process.env.NEXT_PUBLIC_PROTOTIPO === "1";
