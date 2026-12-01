import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FormLogin } from "./form-login";
import { PanelMetalico } from "./panel-metalico";

export const metadata: Metadata = { title: "Iniciar sesión · Xayac" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-[#070707] font-sans text-neutral-100 [color-scheme:dark] lg:grid-cols-2 lg:grid-rows-1 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#ff4d68]">
      <PanelMetalico />
      <div className="flex flex-col px-6 py-6 lg:px-12">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-zinc-400 transition-colors hover:text-white">
          <ArrowLeft size={16} aria-hidden /> Volver al inicio
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <p className="font-mono text-xs tracking-[0.2em] text-zinc-500 uppercase">Acceso</p>
          <div aria-hidden className="my-3 h-px w-6 bg-white/20" />
          <h1>
            <Image src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" width={764} height={182} loading="eager" className="h-9 w-auto" />
          </h1>
          <p className="mt-4 mb-8 text-sm text-zinc-400">Asistencia · Uniformes · Empleados</p>
          <FormLogin />
        </div>
      </div>
    </main>
  );
}
