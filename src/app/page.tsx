import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Landing } from "@/components/landing/landing";
import { createClient } from "@/lib/supabase/server";

const title = "Xayac · Checador de asistencia";
const description = "Checador de asistencia con kiosko en tu sitio y app para el celular con geolocalización.";

// La imagen para compartir y los iconos salen de los archivos de `app/`.
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "es_MX", siteName: "Xayac", url: "/", title, description },
  twitter: { card: "summary_large_image" },
};

// Depende de la sesión: puede bloquear en servidor.
export const instant = false;

// Sin sesión muestra la landing; con sesión, envía a cada usuario a su módulo según su rol.
export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return <Landing />;

  // Un celular dado de alta como checador va directo al kiosko.
  const { data: dispositivo } = await supabase.rpc("mi_dispositivo");
  if (dispositivo) redirect("/kiosko");

  const { data: perfil } = await supabase
    .from("perfiles").select("rol, activo").eq("id", data.claims.sub).single();

  if (!perfil?.activo) redirect("/pendiente");
  if (perfil.rol === "empleado") redirect("/checar");
  redirect(perfil.rol === "rh" || perfil.rol === "admin" ? "/admin" : "/campo");
}
