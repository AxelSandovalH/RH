import type { Metadata } from "next";
import { Suspense } from "react";
import { BotonSalir } from "@/components/boton-salir";
import { requirePerfil } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Checador, type DatosChecador } from "./checador";

export const metadata: Metadata = { title: "Checar · Xayac" };

async function Contenido() {
  await requirePerfil();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mi_checador");
  if (error || !data) {
    return (
      <p className="my-auto text-center text-neutral-400">
        {error ? "No se pudo cargar. Revisa tu conexión y recarga la página." : "Tu cuenta no está ligada a un empleado activo. Pide a RH que la ligue."}
      </p>
    );
  }
  return <Checador inicial={data as DatosChecador} />;
}

/** Xayac Go: cada persona checa desde su celular, validando que esté en la zona. */
export default function ChecarPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#070707] font-sans text-neutral-100 [color-scheme:dark]">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="h-4 w-auto" />
        <BotonSalir className="min-h-8 text-sm text-neutral-400" texto="Salir" />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
        <Suspense fallback={<p className="my-auto text-center text-sm text-neutral-500">Cargando…</p>}>
          <Contenido />
        </Suspense>
      </main>
    </div>
  );
}
