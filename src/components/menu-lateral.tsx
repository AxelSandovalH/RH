"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Blocks, CalendarClock, ClipboardCheck, Fingerprint, Home, Inbox, Lock, Megaphone, Menu, ScanFace, Shirt, Smartphone, UserCog, Users, X } from "lucide-react";
import { PROTOTIPO } from "@/lib/prototipo/activo";
import { useAplicarTema } from "@/lib/prototipo/tema";
import { useTienda } from "@/lib/prototipo/tienda";
import { BotonTema } from "./boton-tema";

const MODULOS: { href: string; label: string; icon: typeof Home; modulo?: string }[] = [
  { href: "/admin", label: "Inicio", icon: Home },
  { href: "/admin/asistencia", label: "Asistencia", icon: ClipboardCheck },
  { href: "/admin/uniformes", label: "Uniformes y EPP", icon: Shirt, modulo: "uniformes" },
  { href: "/admin/empleados", label: "Empleados", icon: Users },
  { href: "/admin/rostros", label: "Registrar rostros", icon: ScanFace },
  { href: "/admin/huellas", label: "Huellas", icon: Fingerprint, modulo: "huella" },
  { href: "/admin/modulos", label: "Módulos", icon: Blocks },
];

type Enlace = (typeof MODULOS)[number];
const de = (...rutas: string[]) => rutas.map((r) => MODULOS.find((m) => m.href === r)!);

// Con el prototipo encendido el menú va por grupos y suma los módulos nuevos (datos inventados).
const GRUPOS: { titulo?: string; enlaces: Enlace[] }[] = PROTOTIPO
  ? [
      { titulo: "Diario", enlaces: [...de("/admin", "/admin/asistencia"), { href: "/admin/peticiones", label: "Peticiones", icon: Inbox }] },
      { titulo: "Equipo", enlaces: [...de("/admin/empleados"), { href: "/admin/horarios", label: "Horarios", icon: CalendarClock }, { href: "/admin/avisos", label: "Avisos", icon: Megaphone }] },
      { titulo: "Según tu plan", enlaces: de("/admin/uniformes", "/admin/rostros", "/admin/huellas", "/admin/modulos") },
      { titulo: "En prueba", enlaces: [{ href: "/admin/trabajador", label: "Trabajador", icon: Smartphone }, { href: "/admin/encargado", label: "Encargado", icon: UserCog }] },
    ]
  : [{ enlaces: MODULOS }];

export function MenuLateral({ pie, modulos = null }: { pie: React.ReactNode; modulos?: string[] | null }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  useAplicarTema(PROTOTIPO);
  const pendientes = useTienda().peticiones.filter((p) => p.estado === "pendiente").length;

  const enlaces = (
    <nav className="flex flex-col gap-5">
      {GRUPOS.map(({ titulo, enlaces: lista }) => (
        <div key={titulo ?? "todos"} className="flex flex-col gap-1">
          {titulo && <p className={`px-3 text-xs ${titulo === "En prueba" ? "text-amber-300" : "text-neutral-500"}`}>{titulo}</p>}
          {lista.map(({ href, label, icon: Icono, modulo }) => {
            const bloqueado = !!modulo && !!modulos && !modulos.includes(modulo);
            const activo = href === "/admin" ? ruta === href : ruta.startsWith(href);
            return (
              <Link
                key={href}
                href={bloqueado ? "/admin/modulos" : href}
                onClick={() => {
                  setAbierto(false);
                  window.dispatchEvent(new CustomEvent("xayac:menu", { detail: href })); // si ya está ahí, vuelve a su inicio
                }}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  activo ? "bg-emerald-400/10 font-medium text-emerald-400" : "text-neutral-400 hover:bg-white/5 hover:text-neutral-100"
                }`}
              >
                <Icono size={18} />
                {label}
                {bloqueado && <Lock size={14} className="ml-auto text-neutral-500" aria-label="No contratado" />}
                {href === "/admin/peticiones" && pendientes > 0 && (
                  <span className="ml-auto rounded-full bg-amber-300 px-2 text-xs font-semibold text-neutral-950" aria-label={`${pendientes} pendientes`}>{pendientes}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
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
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 overflow-y-auto border-r border-white/10 bg-[#0b0b0b] p-3 py-6 md:flex">
        {marca}
        {enlaces}
        <div className="mt-auto">{PROTOTIPO && <BotonTema className="mb-2 w-full" />}{pie}</div>
      </aside>

      {/* Celular */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#070707]/85 px-4 py-2 backdrop-blur md:hidden">
        <button onClick={() => setAbierto(true)} aria-label="Abrir menú" className="-ml-2 flex size-12 items-center justify-center">
          <Menu size={28} />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/xayac-logo-horizontal-blanco.svg" alt="Xayac" className="h-5 w-auto" />
      </header>
      {abierto && (
        <div className="fixed inset-0 z-30 bg-black/70 md:hidden" onClick={() => setAbierto(false)}>
          <aside className="flex h-full w-72 flex-col gap-8 overflow-y-auto border-r border-white/10 bg-[#0b0b0b] p-3 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              {marca}
              <button onClick={() => setAbierto(false)} aria-label="Cerrar menú">
                <X />
              </button>
            </div>
            {enlaces}
            <div className="mt-auto">{PROTOTIPO && <BotonTema className="mb-2 w-full" />}{pie}</div>
          </aside>
        </div>
      )}
    </>
  );
}
