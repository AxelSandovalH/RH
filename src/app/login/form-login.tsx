"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ETIQUETA = "flex flex-col gap-2 font-mono text-xs tracking-[0.2em] text-zinc-400 uppercase";
const CAMPO =
  "min-h-12 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-base tracking-normal text-white normal-case transition-colors hover:border-white/20 focus:border-white/40";

export function FormLogin() {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function entrar(formData: FormData) {
    setCargando(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    });
    if (error) {
      setError("Correo o contraseña incorrectos");
      setCargando(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form action={entrar} className="flex flex-col gap-5">
      <label className={ETIQUETA}>
        Correo
        <input name="email" type="email" required autoComplete="email" className={CAMPO} />
      </label>
      <label className={ETIQUETA}>
        Contraseña
        <input name="password" type="password" required autoComplete="current-password" className={CAMPO} />
      </label>
      <button type="submit" disabled={cargando}
        className="mt-1 min-h-12 cursor-pointer rounded-xl border border-white/15 bg-gradient-to-b from-[#d7183a] to-[#8a0a1f] px-4 font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] transition-[filter] hover:brightness-110 disabled:cursor-default disabled:opacity-60">
        {cargando ? "Entrando…" : "Entrar"}
      </button>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </form>
  );
}
