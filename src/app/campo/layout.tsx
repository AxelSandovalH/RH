import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { BotonSalir } from "@/components/boton-salir";

async function Protegido({ children }: { children: React.ReactNode }) {
  const perfil = await requirePerfil();
  if (perfil.rol === "empleado") redirect("/checar");
  return (
    <>
      <p className="mb-4 text-sm text-neutral-400">{perfil.nombre}</p>
      {children}
    </>
  );
}

export default function CampoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#070707] font-sans text-neutral-100 [color-scheme:dark]">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#070707]/85 px-4 py-3 backdrop-blur">
        <p className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="h-4 w-auto" /><span className="font-mono text-xs tracking-[0.2em] text-emerald-400 uppercase">Campo</span></p>
        <BotonSalir className="py-1 text-sm text-neutral-400" texto="Salir" />
      </header>
      <main className="mx-auto max-w-lg p-4">
        <Suspense fallback={<p className="text-sm text-neutral-500">Cargando…</p>}>
          <Protegido>{children}</Protegido>
        </Suspense>
      </main>
    </div>
  );
}
