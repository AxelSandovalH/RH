// Landing pública de Xayac, basada en axelsandoval.dev/es/checador.
import Image from "next/image";
import Link from "next/link";
import { Blocks, CalendarCheck, Check, ClipboardCheck, Fingerprint, LogIn, MapPin, Plus, ScanFace, Shirt, Smartphone, Users, X } from "lucide-react";
import { BotonAgenda } from "./agenda";
import { CarruselScroll } from "./carrusel-scroll";
import { ChatFlotante } from "./chat-flotante";
import { CtaPuntero } from "./cta-puntero";
import { Hero } from "./hero";
import { ScrollSuave } from "./scroll-suave";
import { CalendarioVigencia, EntradaVerde } from "./seccion-ley";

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
    texto: "La persona se identifica con tarjeta o huella y la cámara confirma su rostro. La entrada o salida queda guardada.",
    puntos: [
      "Tarjeta RFID o huella dactilar, a tu elección",
      "Reconocimiento facial como segundo factor",
      "Pantalla, cámara y lector, con una Raspberry Pi",
      "Si se cae el internet, guarda las checadas y las envía al volver",
    ],
    encuadre: "50% 34%",
    video: { ...video("checador-oficina"), descripcion: "El kiosko instalado en la oficina." },
  },
  {
    icono: MapPin,
    etiqueta: "Para equipos fuera de oficina",
    titulo: "App en el celular",
    texto: "Marca entrada o salida desde el navegador, sin tienda de apps, validando que esté dentro de tu zona.",
    puntos: ["Zona definida por ti (radio y precisión del GPS)", "Intentos fuera de zona quedan con su motivo"],
    encuadre: "50% 68%",
    video: { ...video("checador-celular"), descripcion: "La checada desde el celular." },
  },
];

const TITULO_LAMINA = "mt-2 text-2xl font-semibold tracking-tight text-balance md:mt-3 md:text-4xl";
const TEXTO_LAMINA = "mt-3 text-sm leading-relaxed text-pretty text-neutral-400 md:mt-5 md:text-base";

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

const SISTEMA = [
  { icono: ClipboardCheck, nombre: "Asistencia", texto: "Quién llegó, quién falta y los retardos de cada día, con historial por persona y reportes para Excel." },
  { icono: Users, nombre: "Empleados", texto: "Tu plantilla en un solo lugar: puesto, servicio y tallas de cada persona." },
  { icono: Shirt, nombre: "Uniformes y EPP", texto: "Inventario por prenda y talla. Los supervisores piden desde campo y RH aprueba y entrega." },
  { icono: ScanFace, nombre: "Rostros y huellas", texto: "Registra el rostro y la huella de cada persona para que el kiosko la reconozca." },
];

// Capturas del sistema con datos de prueba.
const PANTALLAS = [
  {
    nombre: "XAYAC Check-in", detalle: "El kiosko en tu sitio", ancho: 1600, alto: 2134, columnas: "grid-cols-3", sizes: "(min-width: 1024px) 12rem, 33vw",
    capturas: [
      ["kiosko-reloj", "Inicio con reloj", "Kiosko en espera con el logo de Xayac y la hora."],
      ["kiosko-registro", "Registro con huella", "Kiosko con el lector conectado que pide poner el dedo."],
      ["kiosko-confirmacion", "Entrada confirmada", "Kiosko que confirma la entrada con el nombre y la hora."],
    ],
  },
  {
    nombre: "XAYAC Go", detalle: "La app en el celular", ancho: 780, alto: 1688, columnas: "grid-cols-3", sizes: "(min-width: 1024px) 12rem, 33vw",
    capturas: [
      ["app-acceso", "Acceso", "Pantalla de acceso con correo y contraseña en el celular."],
      ["app-ubicacion", "Registro por ubicación", "La app con la hora y el botón para registrar la entrada con la ubicación."],
      ["app-confirmacion", "Entrada registrada", "La app confirma la entrada con la hora y el lugar."],
    ],
  },
  {
    nombre: "Panel del administrador", detalle: "Lo que ve RH", ancho: 2560, alto: 1600, columnas: "md:grid-cols-3", sizes: "(min-width: 768px) 23rem, 100vw",
    capturas: [
      ["panel-historial", "Historial de un empleado", "Historial de una persona: entradas, salidas, retardos y faltas por día."],
      ["panel-retardos", "Horarios y retardos", "Horarios con su tolerancia y lista de llegadas tarde."],
      ["panel-reportes", "Reportes", "Reporte por persona con asistencia, retardos, faltas y horas."],
    ],
  },
];

const MARCO = "overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0b]";

/** Miniatura que se ve en grande sobre la página. El popover nativo cierra con la X, un toque o Esc. */
function Captura({ archivo, alt, ancho, alto, sizes, className = "" }: {
  archivo: string; alt: string; ancho: number; alto: number; sizes: string; className?: string;
}) {
  const id = `captura-${archivo}`;
  const src = `/capturas/${archivo}.jpg`;
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`Ver en grande: ${alt}`}
        className={`${MARCO} block w-full cursor-zoom-in transition-colors hover:border-emerald-400/50 ${className}`}>
        <Image src={src} alt={alt} width={ancho} height={alto} sizes={sizes} className="h-auto w-full" />
      </button>
      <div id={id} popover="auto" data-lenis-prevent className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-black/95 p-0">
        <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Cerrar imagen"
          className="flex h-full w-full cursor-zoom-out items-center justify-center px-4 py-20">
          <Image src={src} alt={alt} width={ancho} height={alto} sizes="100vw" className="h-auto max-h-full w-auto max-w-full rounded-xl" />
          <span aria-hidden className="absolute top-4 right-4 flex min-h-11 items-center gap-2 rounded-full bg-neutral-100 px-5 text-sm font-semibold text-neutral-950">
            <X size={18} /> Cerrar
          </span>
        </button>
      </div>
    </>
  );
}

const PLANES = [
  {
    icono: Smartphone,
    nombre: "App",
    para: "Equipos en campo o en varias sedes.",
    pago: "Sólo mensualidad",
    incluye: ["Checada desde el celular, sin tienda de apps", "Zona de checada definida por ti", "Panel de asistencia y catálogo de empleados"],
  },
  {
    icono: Fingerprint,
    nombre: "Kiosko",
    para: "Oficinas, plantas y tiendas con un punto de entrada.",
    pago: "Equipo en un solo pago + mensualidad",
    incluye: ["Tarjeta RFID o huella, con rostro como segundo factor", "Guarda las checadas si se cae el internet", "Todo lo del plan App"],
    destacado: true,
  },
  {
    icono: Blocks,
    nombre: "A la medida",
    para: "Operaciones que quieren más que el checador.",
    pago: "Cotización según tus módulos",
    incluye: ["Kiosko y app combinados", "Módulo de uniformes y EPP", "Crece hacia un ERP para tu operación"],
  },
];

const NAV = [
  ["#como-funciona", "Cómo funciona"],
  ["#sistema", "Sistema"],
  ["#planes", "Planes"],
  ["#preguntas", "Preguntas"],
];

function BotonDemo({ children = "Agenda una demo de 10 minutos", className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <BotonAgenda whatsapp={DEMO}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-neutral-100 px-6 font-semibold text-neutral-950 transition-colors hover:bg-white [--brillo:rgb(0_0_0/0.13)] ${className}`}>
      <CalendarCheck size={18} aria-hidden />
      {children}
    </BotonAgenda>
  );
}

function BotonLogin({ className = "" }) {
  return (
    <Link href="/login" data-cta=""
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
      <CtaPuntero />
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-black">
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070707]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="shrink-0 py-3">
            <Image src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" width={764} height={182} loading="eager" className="h-[1.125rem] w-auto sm:h-[1.375rem]" />
          </Link>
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
          <CarruselScroll
            id="como-funciona"
            etiqueta="Xayac en producción"
            laminas={[
              {
                ...video("checador-kiosko"),
                descripcion: "El kiosko en reposo: la hora y el aviso para acercar la tarjeta.",
                encuadre: "95% 50%",
                contenido: (
                  <>
                    <p className="flex items-start gap-2 text-sm font-medium text-emerald-400">
                      <MapPin size={18} className="shrink-0" aria-hidden /> Ya operando en servicios náuticos de Los Cabos, BCS
                    </p>
                    <h2 className={TITULO_LAMINA}>Conócelo operando en producción.</h2>
                    <p className="mt-2 text-[0.8125rem] leading-relaxed text-pretty text-neutral-400 md:mt-5 md:text-base">
                      Kiosko físico con lector RFID y cámara, conectado a app móvil con geolocalización. Activo en una
                      empresa de servicios náuticos en Los Cabos.
                    </p>
                    <dl className="mt-3 grid grid-cols-[auto_auto] justify-start gap-x-8 border-t border-white/10 pt-3 md:mt-8 md:gap-x-12 md:pt-6">
                      <div>
                        <dt className="text-lg font-semibold tracking-tight md:text-2xl">2 unidades</dt>
                        <dd className="mt-1 text-xs text-neutral-400 md:text-sm">Instaladas y en uso</dd>
                      </div>
                      <div>
                        <dt className="sr-only">Cliente</dt>
                        <dd className="text-lg font-semibold tracking-tight md:text-2xl">Papillon Yachts</dd>
                      </div>
                    </dl>
                  </>
                ),
              },
              ...MODALIDADES.map(({ icono: Icono, etiqueta, titulo, texto, puntos, encuadre, video: v }) => ({
                ...v,
                encuadre,
                puntos,
                contenido: (
                  <>
                    <p className="flex items-center gap-2 text-sm font-medium text-emerald-400">
                      <Icono size={18} aria-hidden /> {etiqueta}
                    </p>
                    <h2 className={TITULO_LAMINA}>{titulo}</h2>
                    <p className={TEXTO_LAMINA}>{texto}</p>
                  </>
                ),
              })),
            ]}
          />
          <EntradaVerde
            id="por-que-ahora"
            titulo="Registrar la jornada ya no es opcional"
            pantalla={
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs tracking-[0.2em] uppercase">Reforma laboral 2026</p>
                <p aria-hidden data-titular className="mt-4 text-[clamp(2.5rem,8.2vw,7.5rem)] leading-[0.95] font-semibold text-neutral-950 select-none md:mt-6">
                  <span className="hidden md:block">Registrar la jornada</span>
                  <span className="hidden md:block">ya no es opcional.</span>
                  <span className="block md:hidden">Registrar la</span>
                  <span className="block md:hidden">jornada ya no</span>
                  <span className="block md:hidden">es opcional.</span>
                </p>
                <div className="mt-8 md:mt-10">
                  <CalendarioVigencia />
                </div>
              </div>
            }
            bloque={
              <>
                <h3 data-bloque-titulo className="text-4xl font-semibold tracking-tight text-balance opacity-0 md:text-6xl">
                  Lo que dice la ley
                </h3>
                <ol className="mt-6 grid w-full gap-3 md:mt-12 md:grid-cols-3 md:gap-4">
                  {[
                    ["1 may 2026", "Publicada en el DOF", "Se agrega el artículo 132, fracción XXXIV: registrar de forma electrónica el inicio y el término de la jornada."],
                    ["1 ene 2027", "Reglas de la STPS", "Entran en vigor las disposiciones que definen el alcance del registro y sus excepciones."],
                    ["250 a 5,000 UMA", "Multa por incumplir", "Es la sanción que prevé la ley para el patrón que no lleve el registro."],
                  ].map(([dato, hito, texto]) => (
                    <li key={dato} data-tarjeta className="rounded-3xl bg-[#04130c] p-5 text-neutral-100 opacity-0 md:p-7">
                      <p className="text-2xl font-semibold tracking-tight tabular-nums md:text-4xl">{dato}</p>
                      <p className="mt-1 text-sm font-semibold text-emerald-400 md:mt-2">{hito}</p>
                      <p className="mt-2 text-sm leading-relaxed text-neutral-300 md:mt-4">{texto}</p>
                    </li>
                  ))}
                </ol>
              </>
            }
            pie={
              <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
                <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <p className="max-w-xl text-xl font-semibold tracking-tight text-balance md:text-2xl">
                    Xayac registra cada entrada y salida con un kiosko en tu sitio y una app en el celular.
                  </p>
                  <BotonDemo className="bg-[#04130c]! text-white! hover:bg-black! [--brillo:rgb(255_255_255/0.2)]! md:shrink-0" />
                </div>
                <p className="mt-8 max-w-2xl text-sm font-medium opacity-80">
                  Xayac no sustituye asesoría legal: confirma con tu abogado o contador qué te corresponde.
                </p>
              </div>
            }
          />
        </Hero>

        <div className="mx-auto max-w-6xl px-4">
          <Seccion id="sistema" etiqueta="El sistema" titulo="Más que un checador: el panel de tu operación.">
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
              <div>
                <p className="max-w-xl leading-relaxed text-neutral-400">
                  Cada checada llega a un panel en la nube donde RH ve la asistencia del día, administra a su gente y lleva lo que la operación necesita. Activas sólo los módulos que usas.
                </p>
                <dl className="mt-8 grid gap-6 sm:grid-cols-2">
                  {SISTEMA.map(({ icono: Icono, nombre, texto }) => (
                    <div key={nombre}>
                      <dt className="flex items-center gap-2 font-semibold">
                        <Icono size={18} className="text-emerald-400" aria-hidden /> {nombre}
                      </dt>
                      <dd className="mt-2 text-sm leading-relaxed text-neutral-400">{texto}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-8 flex items-start gap-2 border-t border-white/10 pt-6 text-sm leading-relaxed text-neutral-300">
                  <Blocks size={18} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden />
                  Empieza con el checador y suma módulos hasta tener un ERP a la medida de tu operación.
                </p>
              </div>
              <figure>
                <Captura archivo="panel-asistencia" alt="Panel del administrador: quién llegó, quién falta y los retardos del día." ancho={2560} alto={1600}
                  sizes="(min-width: 1024px) 36rem, 100vw" className="shadow-2xl shadow-emerald-400/5" />
                <figcaption className="mt-3 text-sm text-neutral-400">Asistencia del día: quién llegó y quién falta. Datos de prueba.</figcaption>
              </figure>
            </div>
            <div className="mt-16 grid items-start gap-12 lg:grid-cols-2">
              {PANTALLAS.map(({ nombre, detalle, ancho, alto, columnas, sizes, capturas }) => (
                <div key={nombre} className="lg:last:col-span-2">
                  <h3 className="text-xl font-semibold tracking-tight">{nombre}</h3>
                  <p className="mt-1 text-sm text-neutral-400">{detalle}</p>
                  <div className={`mt-5 grid gap-3 md:gap-4 ${columnas}`}>
                    {capturas.map(([archivo, titulo, alt]) => (
                      <figure key={archivo}>
                        <Captura archivo={archivo} alt={alt} ancho={ancho} alto={alto} sizes={sizes} />
                        <figcaption className="mt-3 text-xs text-neutral-400 md:text-sm">{titulo}</figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Seccion>

          <Seccion id="planes" etiqueta="Planes" titulo="Elige cómo checa tu equipo.">
            <ul className="grid gap-4 md:grid-cols-3">
              {PLANES.map(({ icono: Icono, nombre, para, pago, incluye, destacado }) => (
                <li key={nombre}
                  className={`flex flex-col rounded-3xl border p-6 md:p-8 ${destacado ? "border-emerald-400/60 bg-emerald-400/[0.06]" : "border-white/10 bg-white/[0.02]"}`}>
                  <Icono size={24} className="text-emerald-400" aria-hidden />
                  <h3 className="mt-5 text-2xl font-semibold tracking-tight">{nombre}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-400">{para}</p>
                  <p className="mt-6 text-sm font-semibold">{pago}</p>
                  <ul className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm leading-relaxed text-neutral-300">
                    {incluye.map((punto) => (
                      <li key={punto} className="flex gap-3">
                        <Check size={16} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden />
                        {punto}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <p className="max-w-xl text-sm leading-relaxed text-neutral-400">
                La mensualidad depende de cuántas personas checan. Te damos los montos en la demo.
              </p>
              <BotonDemo className="md:shrink-0" />
            </div>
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
