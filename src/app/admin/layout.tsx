import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { MenuLateral } from "@/components/menu-lateral";
import { requireRH } from "@/lib/auth";
import { misModulos } from "@/lib/modulos";
import { cerrarSesion } from "@/app/acciones-sesion";

async function Usuario() {
  const perfil = await requireRH();
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{perfil.nombre}</p>
        <p className="text-xs capitalize text-neutral-400">{perfil.rol}</p>
      </div>
      <form action={cerrarSesion}>
        <button className="text-neutral-400 hover:text-white" aria-label="Cerrar sesión" title="Cerrar sesión">
          <LogOut size={18} />
        </button>
      </form>
    </div>
  );
}

async function Menu({ pie }: { pie: React.ReactNode }) {
  return <MenuLateral pie={pie} modulos={await misModulos()} />;
}

// El control de acceso corre junto al contenido: si no es RH, redirige.
async function Protegido({ children }: { children: React.ReactNode }) {
  await requireRH();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pie = <Suspense fallback={null}><Usuario /></Suspense>;
  return (
    <div className="min-h-dvh bg-[#070707] font-sans text-neutral-100 [color-scheme:dark] md:flex [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-emerald-400">
      <Suspense fallback={<MenuLateral pie={null} />}>
        <Menu pie={pie} />
      </Suspense>
      <main className="min-w-0 flex-1 p-4 md:p-10">
        <Suspense fallback={<p className="text-sm text-neutral-500">Cargando…</p>}>
          <Protegido>{children}</Protegido>
        </Suspense>
      </main>
    </div>
  );
}
