/**
 * En computadora dibuja un celular; en un celular real ocupa toda la pantalla, como la vería la persona.
 * `translate-x-0` hace que lo que es `fixed` adentro se quede dentro del celular.
 */
export function Celular({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 translate-x-0 overflow-hidden bg-[#070707] md:static md:mx-auto md:h-[calc(100dvh-13rem)] md:max-h-[800px] md:min-h-[600px] md:w-full md:max-w-[402px] md:rounded-[2.25rem] md:border-[6px] md:border-neutral-700 xl:col-start-2">
      <div className="h-full overflow-y-auto overscroll-contain [scrollbar-width:none]">{children}</div>
    </div>
  );
}
