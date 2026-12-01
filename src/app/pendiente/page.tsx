import { BotonSalir } from "@/components/boton-salir";

export default function PendientePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-4">
      <h1 className="text-xl font-semibold">Cuenta pendiente de activación</h1>
      <p className="text-sm text-neutral-500">
        Tu cuenta ya quedó registrada. Recursos Humanos debe activarla y asignarte un rol
        antes de que puedas usar el sistema.
      </p>
      {/* Enlace normal, no <Link>: "/" debe volver a consultar la cuenta en el servidor. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="mt-2 rounded-lg bg-emerald-700 px-4 py-3 text-center font-medium text-white">
        Ya me activaron: revisar
      </a>
      <BotonSalir className="justify-center py-2 text-sm text-neutral-500" texto="Entrar con otra cuenta" />
    </main>
  );
}
