import { BotonSalir } from "@/components/boton-salir";

export default function PendientePage() {
  return (
    <main className="flex min-h-dvh flex-col justify-center bg-[#070707] p-4 font-sans text-neutral-100 [color-scheme:dark]">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <p className="font-mono text-xs tracking-[0.2em] text-emerald-400 uppercase">Xayac</p>
      <h1 className="text-2xl font-semibold tracking-tight text-balance">Cuenta pendiente de activación</h1>
      <p className="text-sm text-neutral-400">
        Tu cuenta ya quedó registrada. Recursos Humanos debe activarla y asignarte un rol
        antes de que puedas usar el sistema.
      </p>
      {/* Enlace normal, no <Link>: "/" debe volver a consultar la cuenta en el servidor. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="mt-2 rounded-xl bg-emerald-400 px-4 py-3 text-center font-semibold text-neutral-950">
        Ya me activaron: revisar
      </a>
      <BotonSalir className="justify-center py-2 text-sm text-neutral-400" texto="Entrar con otra cuenta" />
      </div>
    </main>
  );
}
