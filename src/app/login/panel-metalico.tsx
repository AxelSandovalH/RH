// Panel decorativo del acceso: metal rojo que se funde a metal negro, con toques de luz.

// Grano horizontal de metal cepillado (ruido muy estirado), en línea para no pedir otro archivo.
const CEPILLADO =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600'%3E%3Cfilter id='m'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.004 0.7' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23m)'/%3E%3C/svg%3E\")";

export function PanelMetalico() {
  return (
    <div aria-hidden className="relative isolate h-44 overflow-hidden bg-[#070707] lg:h-auto">
      {/* Cuerpo: rojo metálico a negro metálico */}
      <div className="absolute inset-0 bg-[linear-gradient(158deg,#2a0206_0%,#7d0a1a_16%,#d1142f_29%,#8a0a1d_38%,#3a050d_52%,#151012_66%,#1c1c1f_76%,#0c0c0d_88%,#070707_100%)]" />
      <div className="absolute inset-0 opacity-35 mix-blend-overlay" style={{ backgroundImage: CEPILLADO }} />
      {/* Luces: un destello suave arriba y dos filos sobre el metal */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_30%_at_28%_22%,rgb(255_214_214/0.32),transparent_70%)] mix-blend-screen" />
      <div className="absolute inset-0 bg-[linear-gradient(112deg,transparent_31%,rgb(255_226_226/0.05)_37%,rgb(255_236_236/0.26)_40.5%,rgb(255_226_226/0.04)_43%,transparent_50%)] mix-blend-screen" />
      <div className="absolute inset-0 bg-[linear-gradient(112deg,transparent_62%,rgb(255_255_255/0.09)_66%,transparent_69%)]" />

      {/* Isotipo en relieve */}
      <svg viewBox="475 135 282 276" className="absolute top-1/2 left-1/2 w-24 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_24px_40px_rgb(0_0_0/0.6)] lg:w-[42%] lg:max-w-sm">
        <defs>
          <linearGradient id="acero" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="#f4f4f5" />
            <stop offset="0.35" stopColor="#8b8b92" />
            <stop offset="0.55" stopColor="#2b2b30" />
            <stop offset="1" stopColor="#101012" />
          </linearGradient>
          <linearGradient id="rubi" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff8b9a" />
            <stop offset="0.4" stopColor="#ff1f43" />
            <stop offset="1" stopColor="#5a0512" />
          </linearGradient>
        </defs>
        <g stroke="rgb(255 255 255 / 0.35)" strokeWidth="0.8">
          <path fill="url(#acero)" d="M483 143h46l65 109v43l-65 108h-46l60-130z" />
          <path fill="url(#acero)" d="M749 143h-46l-65 109v43l65 108h46l-60-130z" />
          <path fill="url(#rubi)" d="M566 143h100l-50 84z" />
        </g>
      </svg>

      {/* Fundido hacia el lado del formulario */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#070707] lg:bg-[linear-gradient(90deg,transparent_62%,#070707_100%),linear-gradient(180deg,transparent_60%,rgb(7_7_7/0.85)_100%)]" />
    </div>
  );
}
