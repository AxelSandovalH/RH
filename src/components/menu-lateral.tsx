"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Blocks, ClipboardCheck, Fingerprint, Home, Lock, Menu, ScanFace, Shirt, Smartphone, Users, X } from "lucide-react";
import { PanelTrabajador } from "@/components/panel-trabajador";

const MODULOS: { href: string; label: string; icon: typeof Home; modulo?: string }[] = [
  { href: "/admin", label: "Inicio", icon: Home },
  { href: "/admin/asistencia", label: "Asistencia", icon: ClipboardCheck },
  { href: "/admin/uniformes", label: "Uniformes y EPP", icon: Shirt, modulo: "uniformes" },
  { href: "/admin/empleados", label: "Empleados", icon: Users },
  { href: "/admin/rostros", label: "Registrar rostros", icon: ScanFace },
  { href: "/admin/huellas", label: "Huellas", icon: Fingerprint, modulo: "huella" },
  { href: "/admin/modulos", label: "Módulos", icon: Blocks },
];

export function MenuLateral({ pie, modulos = null }: { pie: React.ReactNode; modulos?: string[] | null }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [trabajador, setTrabajador] = useState(false);

  const enlaces = (
    <nav className="flex flex-col gap-1">
      {MODULOS.map(({ href, label, icon: Icono, modulo }) => {
        const bloqueado = !!modulo && !!modulos && !modulos.includes(modulo);
        const activo = href === "/admin" ? ruta === href : ruta.startsWith(href);
        return (
          <Link
            key={href}
            href={bloqueado ? "/admin/modulos" : href}
            onClick={() => setAbierto(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
              activo ? "bg-emerald-400/10 font-medium text-emerald-400" : "text-neutral-400 hover:bg-white/5 hover:text-neutral-100"
            }`}
          >
            <Icono size={18} />
            {label}
            {bloqueado && <Lock size={14} className="ml-auto text-neutral-500" aria-label="No contratado" />}
          </Link>
        );
      })}

      {/* Prototipo: acceso para diseñar la vista del trabajador, aparte de los módulos de RH. */}
      <div className="mt-4 border-t border-white/10 pt-4">
        <button
          type="button"
          aria-pressed={trabajador}
          onClick={() => {
            setTrabajador(!trabajador);
            setAbierto(false);
          }}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
            trabajador ? "bg-white/10 text-neutral-100" : "text-neutral-400 hover:bg-white/5 hover:text-neutral-100"
          }`}
        >
          <Smartphone size={18} />
          Trabajador
          <span className="ml-auto rounded-full bg-amber-400/10 px-2 py-0.5 text-xs font-medium text-amber-300">Prueba</span>
        </button>
      </div>
    </nav>
  );

  const marca = (
    <div className="px-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="h-5 w-auto" />
      <p className="mt-2 font-mono text-[0.65rem] tracking-[0.2em] text-emerald-400 uppercase">Recursos Humanos</p>
    </div>
  );

  return (
    <>
      {/* Escritorio */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 border-r border-white/10 bg-[#0b0b0b] p-3 py-6 md:flex">
        {marca}
        {enlaces}
        <div className="mt-auto">{pie}</div>
      </aside>

      {/* Celular */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#070707]/85 px-4 py-3 backdrop-blur md:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="h-4 w-auto" />
        <button onClick={() => setAbierto(true)} aria-label="Abrir menú">
          <Menu />
        </button>
      </header>
      {abierto && (
        <div className="fixed inset-0 z-30 bg-black/70 md:hidden" onClick={() => setAbierto(false)}>
          <aside className="flex h-full w-72 flex-col gap-8 border-r border-white/10 bg-[#0b0b0b] p-3 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              {marca}
              <button onClick={() => setAbierto(false)} aria-label="Cerrar menú">
                <X />
              </button>
            </div>
            {enlaces}
            <div className="mt-auto">{pie}</div>
          </aside>
        </div>
      )}

      {trabajador && <PanelTrabajador cerrar={() => setTrabajador(false)} />}
    </>
  );
}
