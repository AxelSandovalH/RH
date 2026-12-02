import { Suspense } from "react";
import { requirePerfil } from "@/lib/auth";
import { BotonSalir } from "@/components/boton-salir";

async function Protegido({ children }: { children: React.ReactNode }) {
  const perfil = await requirePerfil();
  return (
    <>
      <p className="mb-4 text-sm text-neutral-500">{perfil.nombre}</p>
      {children}
    </>
  );
}

export default function CampoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-900">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3">
        <p className="font-semibold">Xayac · Campo</p>
        <BotonSalir className="py-1 text-sm text-neutral-500" texto="Salir" />
      </header>
      <main className="mx-auto max-w-lg p-4">
        <Suspense fallback={<p className="text-sm text-neutral-400">Cargando…</p>}>
          <Protegido>{children}</Protegido>
        </Suspense>
      </main>
    </div>
  );
}
