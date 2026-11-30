// Landing pública de Xayac, basada en axelsandoval.dev/es/checador.
import Link from "next/link";
import { CalendarCheck, Check, Fingerprint, LogIn, MapPin, Plus } from "lucide-react";
import { ChatFlotante } from "./chat-flotante";
import { Hero } from "./hero";
import { ScrollSuave } from "./scroll-suave";
import { VideoDemo } from "./video-demo";

const WHATSAPP = "526242370966";
const wa = (texto: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
const DEMO = wa("Hola, vi la página de Xayac y me gustaría una demo. Mi negocio es: ");

// Videos y portadas en public/videos/ (copiados de axelsandoval.dev/es/checador).
const video = (nombre: string) => ({ src: `/videos/${nombre}.mp4`, poster: `/videos/${nombre}-poster.jpg` });

const MODALIDADES = [
  {
    icono: Fingerprint,
    etiqueta: "En uso hoy",
    titulo: "Kiosko de doble factor",
    texto:
      "La persona se identifica con su tarjeta RFID o con su huella dactilar, y la cámara compara su rostro con el registrado como segundo factor. La pantalla confirma nombre y hora, y la entrada o la salida queda guardada.",
    puntos: [
      "Tarjeta RFID o huella dactilar, a tu elección",
      "Reconocimiento facial como segundo factor",
      "Pantalla, cámara y lector, con una Raspberry Pi",
      "Si se cae el internet, guarda las checadas y las envía al volver",
    ],
    video: { ...video("checador-oficina"), descripcion: "El kiosko instalado en la oficina." },
  },
  {
    icono: MapPin,
    etiqueta: "Para equipos fuera de oficina",
    titulo: "App en el celular",
    texto:
      "Para quien trabaja fuera de un punto fijo: marca entrada o salida y el sistema valida que esté dentro de la zona que definiste. Se abre en el navegador, sin tienda de apps.",
    puntos: ["Zona definida por ti (radio y precisión del GPS)", "Intentos fuera de zona quedan con su motivo"],
    video: { ...video("checador-celular"), descripcion: "La checada desde el celular." },
  },
];

const GIROS = [
  ["Hoteles y restaurantes", "Kiosko con tarjeta o huella, con rostro, en la entrada del personal."],
  ["Constructoras", "App en el celular, con una zona por obra."],
  ["Empresas de seguridad", "App en el celular, con una zona por puesto."],
  ["Transporte", "App para quien va en ruta, y kiosko en la base."],
];

const PRIVACIDAD = [
  ["Qué se captura", "Según la modalidad: número de tarjeta o huella dactilar, foto en cada checada con tarjeta, rasgos del rostro registrado y ubicación del celular al checar. Sirve sólo para registrar y verificar la asistencia."],
  ["Consentimiento", "Son datos personales de cada trabajador: tu empresa debe informarles y pedir su consentimiento antes de usarlos. El aviso de este sitio no sustituye el de tu empresa."],
  ["Dónde y quién", "En una base de datos y un almacenamiento en la nube (Supabase); si se cae el internet, las checadas del kiosko esperan en el propio equipo hasta enviarse. El panel es sólo para cuentas autorizadas de RH u operaciones; el proveedor tiene acceso técnico para dar soporte."],
];

const PREGUNTAS = [
  ["¿Funciona sin internet?", "El kiosko sí: si se cae la conexión, guarda cada checada y la envía en cuanto vuelve el internet. Por ahora esas checadas quedan con la hora en que se envían, no la hora en que la persona checó. La app del celular necesita internet para checar."],
  ["¿Con esto cumplo la reforma?", "El registro electrónico de la jornada es lo que pide la reforma, pero la STPS todavía emitirá los detalles. No prometemos cumplimiento: confirma con tu abogado o contador."],
  ["¿Necesito comprar equipo?", "El kiosko necesita un equipo en tu sitio (Raspberry Pi, lector, pantalla y cámara). La app corre en el celular de cada persona, sin equipo."],
  ["¿Cuánto cuesta?", "El equipo se paga una sola vez y hay una mensualidad por la nube y el soporte, que depende de cuántas personas checan. En la demo te damos los montos."],
];

const NAV = [
  ["#como-funciona", "Cómo funciona"],
  ["#para-quien", "Para quién"],
  ["#preguntas", "Preguntas"],
];

function BotonDemo({ children = "Agenda una demo de 10 minutos", className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <a href={DEMO} target="_blank" rel="noopener noreferrer"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-neutral-100 px-6 font-semibold text-neutral-950 transition-colors hover:bg-white ${className}`}>
      <CalendarCheck size={18} aria-hidden />
      {children}
    </a>
  );
}

function BotonLogin({ className = "" }) {
  return (
    <Link href="/login"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-6 font-medium transition-colors hover:bg-white/10 ${className}`}>
      <LogIn size={18} aria-hidden />
      Iniciar sesión
    </Link>
  );
}

function Seccion({ id, etiqueta, titulo, children }: { id: string; etiqueta: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-20 border-t border-white/10 py-16 md:py-24">
      <p className="font-mono text-xs tracking-[0.2em] text-emerald-400 uppercase">{etiqueta}</p>
      <h2 id={`${id}-titulo`} className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-balance md:text-4xl">{titulo}</h2>
      <div className="mt-10">{children}</div>
    </section>
  );
}

export function Landing() {
  return (
    <div className="min-h-dvh bg-[#070707] font-sans text-neutral-100 [color-scheme:dark] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-emerald-400">
      <ScrollSuave />
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-black">
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070707]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">Xayac</Link>
          <nav aria-label="Secciones" className="hidden gap-8 text-sm text-neutral-400 md:flex">
            {NAV.map(([href, texto]) => (
              <a key={href} href={href} className="py-3 hover:text-white">{texto}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2 text-sm">
            <BotonLogin className="!min-h-11 !px-4" />
            <BotonDemo className="!min-h-11 !px-4">
              <span className="sm:hidden">Demo</span>
              <span className="hidden sm:inline">Agenda una demo</span>
            </BotonDemo>
          </div>
        </div>
      </header>

      <main id="contenido">
        <Hero>
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-zinc-500 uppercase">Checador de asistencia</p>
            <div aria-hidden className="my-3 h-px w-6 bg-white/20" />
            <p className="max-w-xs text-2xl font-medium tracking-tight text-balance md:text-3xl">
              Asistencia sin hojas ni mensajes.
            </p>
          </div>
          <ul aria-label="Especificaciones del equipo" className="border-l border-white/15 pl-4 font-mono text-xs leading-6 tracking-wider text-zinc-400">
            <li className="text-zinc-200">SYS.01 // TERMINAL BIOMÉTRICA</li>
            <li>RFID + VISIÓN ARTIFICIAL</li>
            <li className="whitespace-pre">{"SYNC EN TIEMPO REAL  •  < 120MS"}</li>
          </ul>
        </Hero>

        <div className="mx-auto max-w-6xl px-4">
          <section className="flex flex-col items-center py-16 text-center md:py-24">
            <p className="max-w-2xl text-xl leading-relaxed text-pretty text-neutral-300 md:text-2xl">
              Xayac es un checador con kiosko en tu sitio y app para el celular con geolocalización. Ya funciona en una
              empresa de servicios náuticos en Los Cabos, con 2 unidades.
            </p>
            <VideoDemo
              {...video("checador-kiosko")}
              descripcion="El kiosko en reposo: la hora y el aviso para acercar la tarjeta."
              proporcion="aspect-square"
              className="mt-12 w-full max-w-lg"
            />
          </section>

          <Seccion id="por-que-ahora" etiqueta="Por qué ahora" titulo="La ley ya pide registrar la jornada de forma electrónica.">
            <ol className="grid gap-4 md:grid-cols-2">
              {[
                ["1 de mayo de 2026", "Se publica en el DOF", "La reforma a la Ley Federal del Trabajo agrega la obligación de llevar un registro electrónico de la jornada de cada trabajador."],
                ["1 de enero de 2027", "Entran en vigor las reglas", "La STPS todavía emitirá las disposiciones sobre su alcance y sus excepciones."],
              ].map(([fecha, hito, texto]) => (
                <li key={fecha} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <p className="text-2xl font-semibold tabular-nums">{fecha}</p>
                  <p className="mt-1 text-sm font-medium text-emerald-400">{hito}</p>
                  <p className="mt-4 leading-relaxed text-neutral-400">{texto}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 max-w-2xl text-sm text-neutral-400">
              Xayac te da el registro electrónico de entradas y salidas. No sustituye asesoría legal: confirma con tu
              abogado o contador qué te corresponde.
            </p>
          </Seccion>

          <Seccion id="como-funciona" etiqueta="Cómo funciona" titulo="Dos formas de checar, un solo registro.">
            <div className="flex flex-col gap-16">
              {MODALIDADES.map(({ icono: Icono, etiqueta, titulo, texto, puntos, video: v }, i) => (
                <article key={titulo} className="grid items-center gap-8 md:grid-cols-2">
                  <div className={i % 2 ? "md:order-2" : ""}>
                    <p className="flex items-center gap-2 text-sm font-medium text-emerald-400">
                      <Icono size={18} aria-hidden /> {etiqueta}
                    </p>
                    <h3 className="mt-2 text-2xl font-semibold">{titulo}</h3>
                    <p className="mt-3 leading-relaxed text-neutral-400">{texto}</p>
                    <ul className="mt-5 flex flex-col gap-3">
                      {puntos.map((p) => (
                        <li key={p} className="flex gap-3">
                          <Check size={18} className="mt-1 shrink-0 text-emerald-400" aria-hidden />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <VideoDemo {...v} proporcion="aspect-[9/16]" className="mx-auto w-full max-w-xs" />
                </article>
              ))}
            </div>
            <p className="mt-12 max-w-2xl text-sm text-neutral-400">
              Cada checada guarda la persona, si fue entrada o salida, fecha, hora y zona; en el kiosko con tarjeta,
              también una foto de respaldo. Un panel web muestra la lista por día.
            </p>
          </Seccion>

          <Seccion id="para-quien" etiqueta="Para quién es" titulo="Negocios con personal por turnos o en varios lugares.">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {GIROS.map(([giro, texto]) => (
                <li key={giro} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <h3 className="font-semibold">{giro}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-400">{texto}</p>
                </li>
              ))}
            </ul>
          </Seccion>

          <Seccion id="privacidad" etiqueta="Privacidad" titulo="Qué datos captura y para qué.">
            <dl className="grid gap-8 md:grid-cols-3">
              {PRIVACIDAD.map(([titulo, texto]) => (
                <div key={titulo}>
                  <dt className="font-semibold">{titulo}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-neutral-400">{texto}</dd>
                </div>
              ))}
            </dl>
            <a href="https://www.axelsandoval.dev/es/privacidad" target="_blank" rel="noopener noreferrer"
              className="mt-6 inline-block py-2 text-sm underline underline-offset-4">
              Aviso de privacidad
            </a>
          </Seccion>

          <Seccion id="preguntas" etiqueta="Preguntas" titulo="Lo que suelen preguntar.">
            <div className="max-w-3xl divide-y divide-white/10 border-y border-white/10">
              {PREGUNTAS.map(([pregunta, respuesta]) => (
                <details key={pregunta} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                    {pregunta}
                    <Plus size={18} className="shrink-0 transition-transform group-open:rotate-45" aria-hidden />
                  </summary>
                  <p className="pb-5 leading-relaxed text-neutral-400">{respuesta}</p>
                </details>
              ))}
            </div>
          </Seccion>

          <section className="border-t border-white/10 py-20 text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">¿Lo vemos funcionando en tu negocio?</h2>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <BotonDemo />
              <BotonLogin />
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-white/10 px-4 pt-8 pb-28 text-center text-sm text-neutral-400">
        Xayac empieza con el checador y puede crecer a un ERP a la medida de tu operación.
      </footer>

      <ChatFlotante whatsapp={wa("Hola, vi la página de Xayac y tengo una pregunta: ")} />
    </div>
  );
}
